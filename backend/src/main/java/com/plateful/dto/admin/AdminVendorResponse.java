package com.plateful.dto.admin;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Data
@Builder
public class AdminVendorResponse {
    private UUID id;
    private UUID userId;
    private String ownerName;
    private String ownerEmail;
    private String restaurantName;
    private String description;
    private String address;
    private Double latitude;
    private Double longitude;
    private String phone;
    private String vendorType;
    private String logoUrl;
    private Boolean verified;
    private BigDecimal rating;
    private Integer totalRatings;
    private Instant createdAt;
}
