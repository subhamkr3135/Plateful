package com.plateful.repository;

import com.plateful.model.entity.Vendor;
import com.plateful.model.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface VendorRepository extends JpaRepository<Vendor, UUID> {
    Optional<Vendor> findByUser(User user);
    Optional<Vendor> findByUserId(UUID userId);
    List<Vendor> findByVerifiedFalse();

    @Query("SELECT v FROM Vendor v JOIN FETCH v.user ORDER BY v.createdAt DESC")
    List<Vendor> findAllWithUser();

    @Query("SELECT v FROM Vendor v JOIN FETCH v.user WHERE v.verified = false ORDER BY v.createdAt DESC")
    List<Vendor> findUnverifiedWithUser();
}
