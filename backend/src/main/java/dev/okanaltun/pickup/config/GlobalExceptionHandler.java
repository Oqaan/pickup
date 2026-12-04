package dev.okanaltun.pickup.config;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import dev.okanaltun.pickup.series.SeriesNotFoundException;
import dev.okanaltun.pickup.suggestion.InvalidSuggestionException;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(SeriesNotFoundException.class)
    public ProblemDetail handleNotFound(SeriesNotFoundException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
    }

    @ExceptionHandler(InvalidSuggestionException.class)
    public ProblemDetail handleInvalidSuggestion(InvalidSuggestionException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }
}
