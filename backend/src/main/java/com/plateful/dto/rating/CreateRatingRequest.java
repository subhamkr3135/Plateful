package com.plateful.dto.rating;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.util.UUID;

@Data
public class CreateRatingRequest {

    @NotNull(message = "Order ID is required")
    private UUID orderId;

    @NotNull(message = "Score is required")
    @Min(value = 1, message = "Score must be at least 1")
    @Max(value = 5, message = "Score must be at most 5")
    private Integer score;

    @Size(max = 1000, message = "Comment must not exceed 1000 characters")
    private String comment;
}
