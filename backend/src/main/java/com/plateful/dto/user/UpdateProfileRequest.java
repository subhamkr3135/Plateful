package com.plateful.dto.user;

import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import lombok.Data;

@Data
public class UpdateProfileRequest {

    @Size(min = 1, max = 120)
    private String name;

    @Size(max = 20)
    private String phone;

    @DecimalMin(value = "-90.0")
    @DecimalMax(value = "90.0")
    private Double latitude;

    @DecimalMin(value = "-180.0")
    @DecimalMax(value = "180.0")
    private Double longitude;

    /** Near-me search radius in kilometres (default 5) */
    @DecimalMin(value = "0.1")
    @DecimalMax(value = "100.0")
    private Double nearMeRadiusKm;
}
