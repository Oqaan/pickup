package dev.okanaltun.pickup.suggestion;

public class InvalidSuggestionException extends RuntimeException {

    public InvalidSuggestionException() {
        super("A suggestion needs at least two characters");
    }
}
