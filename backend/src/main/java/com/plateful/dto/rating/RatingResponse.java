package com.plateful.dto.rating;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
public class RatingResponse {
    private UUID id;
    private String userName;
    private int score;
    private String comment;
    private Instant createdAt;
}
