package dev.okanaltun.pickup.suggestion;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/suggestions")
public class SuggestionController {

    public record SuggestionRequest(String query) {
    }

    private final SuggestionService service;

    public SuggestionController(SuggestionService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<Void> suggest(@RequestBody SuggestionRequest request) {
        service.suggest(request.query());
        return ResponseEntity.noContent().build();
    }
}
