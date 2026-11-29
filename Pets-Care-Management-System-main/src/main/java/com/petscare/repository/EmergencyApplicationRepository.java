package com.petscare.repository;

import com.petscare.entity.EmergencyApplication;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface EmergencyApplicationRepository extends JpaRepository<EmergencyApplication, Integer> {
    List<EmergencyApplication> findAllByOrderByIdDesc();

    @Query("SELECT e FROM EmergencyApplication e WHERE (:cursor IS NULL OR e.id < :cursor) ORDER BY e.id DESC")
    List<EmergencyApplication> findCursorAll(@Param("cursor") Integer cursor, Pageable pageable);

    @Query("SELECT e FROM EmergencyApplication e WHERE e.customerId = :customerId AND (:cursor IS NULL OR e.id < :cursor) ORDER BY e.id DESC")
    List<EmergencyApplication> findCursorByCustomerId(@Param("customerId") Integer customerId, @Param("cursor") Integer cursor, Pageable pageable);
}
