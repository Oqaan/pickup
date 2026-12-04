package dev.okanaltun.pickup.suggestion;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.Test;

class SuggestionServiceTest {

    private final List<String> sent = new ArrayList<>();
    private final SuggestionService service = new SuggestionService(sent::add);

    @Test
    void sendsTheCleanedQuery() {
        service.suggest("  Hori\nmiya   season  2 ");

        assertThat(sent).containsExactly("Hori miya season 2");
    }

    @Test
    void sendsTheSameQueryOnlyOnce() {
        service.suggest("Horimiya");
        service.suggest("horimiya");

        assertThat(sent).containsExactly("Horimiya");
    }

    @Test
    void stopsAtTheHourlyCap() {
        for (int i = 0; i < 30; i++) {
            service.suggest("series " + i);
        }

        assertThat(sent).hasSize(20);
    }

    @Test
    void cutsLongQueries() {
        service.suggest("x".repeat(200));

        assertThat(sent.getFirst()).hasSize(80);
    }

    @Test
    void rejectsQueriesShorterThanTwoCharacters() {
        assertThatThrownBy(() -> service.suggest(" a ")).isInstanceOf(InvalidSuggestionException.class);
        assertThatThrownBy(() -> service.suggest(null)).isInstanceOf(InvalidSuggestionException.class);
    }
}
