package com.sunshare.purchase;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface EnergyPurchaseRepository extends JpaRepository<EnergyPurchase, Long> {

    @Query("SELECT p FROM EnergyPurchase p "
            + "JOIN FETCH p.buyer "
            + "JOIN FETCH p.listing l "
            + "JOIN FETCH l.installation "
            + "JOIN FETCH l.prosumer "
            + "WHERE p.buyer.id = :buyerId "
            + "ORDER BY p.purchasedAt DESC")
    List<EnergyPurchase> findByBuyerIdWithDetails(@Param("buyerId") Long buyerId);

    @Query("SELECT p FROM EnergyPurchase p "
            + "JOIN FETCH p.buyer "
            + "JOIN FETCH p.listing l "
            + "JOIN FETCH l.installation "
            + "JOIN FETCH l.prosumer "
            + "ORDER BY p.purchasedAt DESC")
    List<EnergyPurchase> findAllWithDetails();

    @Query("SELECT p FROM EnergyPurchase p "
            + "JOIN FETCH p.buyer "
            + "JOIN FETCH p.listing l "
            + "JOIN FETCH l.installation "
            + "JOIN FETCH l.prosumer "
            + "WHERE p.id = :id")
    Optional<EnergyPurchase> findByIdWithDetails(@Param("id") Long id);
}
