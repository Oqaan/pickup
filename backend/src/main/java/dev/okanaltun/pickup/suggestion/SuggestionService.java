package dev.okanaltun.pickup.suggestion;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Consumer;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class SuggestionService {

    private static final Logger log = LoggerFactory.getLogger(SuggestionService.class);

    private static final int MAX_LENGTH = 80;
    private static final int HOURLY_CAP = 20;
    private static final long HOUR_MS = 3_600_000;

    private final Consumer<String> sender;
    private final Map<String, Long> recent = new HashMap<>();
    private long windowStart;
    private int sentInWindow;

    @Autowired
    public SuggestionService(@Value("${pickup.discord-webhook:}") String webhook) {
        this(webhook.isBlank() ? query -> log.info("Suggestion: {}", query) : discord(webhook));
    }

    SuggestionService(Consumer<String> sender) {
        this.sender = sender;
    }

    public synchronized void suggest(String raw) {
        String query = clean(raw);
        long now = System.currentTimeMillis();

        if (now - windowStart > HOUR_MS) {
            windowStart = now;
            sentInWindow = 0;
            recent.clear();
        }
        if (sentInWindow >= HOURLY_CAP || recent.putIfAbsent(query.toLowerCase(Locale.ROOT), now) != null) {
            return;
        }
        sentInWindow++;
        sender.accept(query);
    }

    static String clean(String raw) {
        String query = raw == null ? "" : raw.replaceAll("\\p{Cntrl}", " ").replaceAll("\\s+", " ").strip();
        if (query.length() < 2) {
            throw new InvalidSuggestionException();
        }
        return query.length() > MAX_LENGTH ? query.substring(0, MAX_LENGTH) : query;
    }

    private static Consumer<String> discord(String webhook) {
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(
                HttpClient.newBuilder()
                        .version(HttpClient.Version.HTTP_1_1)
                        .connectTimeout(Duration.ofSeconds(3))
                        .build());
        factory.setReadTimeout(Duration.ofSeconds(5));
        RestClient client = RestClient.builder().requestFactory(factory).build();

        return query -> Thread.ofVirtual().start(() -> {
            try {
                client.post()
                        .uri(webhook)
                        .contentType(MediaType.APPLICATION_JSON)
                        // No mentions, so a suggestion like "@everyone" can't ping the server
                        .body(Map.of(
                                "content", "Suggestion: `" + query.replace('`', '\'') + "`",
                                "allowed_mentions", Map.of("parse", List.of())))
                        .retrieve()
                        .toBodilessEntity();
            } catch (Exception e) {
                log.warn("Could not send suggestion {} to Discord: {}", query, e.getMessage());
            }
        });
    }
}
