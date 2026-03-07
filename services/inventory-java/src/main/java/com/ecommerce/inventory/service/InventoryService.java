package com.ecommerce.inventory.service;

import com.ecommerce.inventory.domain.Inventory;
import com.ecommerce.inventory.domain.StockReservation;
import com.ecommerce.inventory.repository.InventoryRepository;
import com.ecommerce.inventory.repository.StockReservationRepository;
import jakarta.inject.Singleton;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import jakarta.transaction.Transactional;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Singleton
public class InventoryService {

    private static final Logger LOG = LoggerFactory.getLogger(InventoryService.class);

    private final InventoryRepository inventoryRepository;
    private final StockReservationRepository reservationRepository;

    public InventoryService(InventoryRepository inventoryRepository,
                            StockReservationRepository reservationRepository) {
        this.inventoryRepository = inventoryRepository;
        this.reservationRepository = reservationRepository;
    }

    public Optional<Inventory> getByProductId(String productId) {
        return inventoryRepository.findByProductId(productId);
    }

    public List<Inventory> getByProductIds(List<String> productIds) {
        return inventoryRepository.findByProductIdIn(productIds);
    }

    @Transactional
    public Inventory updateStock(String productId, int quantity, String warehouseLocation) {
        Optional<Inventory> existing = inventoryRepository.findByProductId(productId);

        if (existing.isPresent()) {
            Inventory inv = existing.get();
            inv.setAvailable(quantity);
            if (warehouseLocation != null) {
                inv.setWarehouseLocation(warehouseLocation);
            }
            return inventoryRepository.update(inv);
        }

        Inventory inv = new Inventory(productId, quantity, 0, warehouseLocation);
        return inventoryRepository.save(inv);
    }

    @Transactional
    public ReservationResult reserveStock(String productId, int quantity, String orderId) {
        Optional<Inventory> inventoryOpt = inventoryRepository.findByProductId(productId);

        if (inventoryOpt.isEmpty()) {
            return new ReservationResult(false, null, 0, "Product not found in inventory");
        }

        Inventory inv = inventoryOpt.get();
        if (inv.getAvailable() < quantity) {
            return new ReservationResult(false, null, inv.getAvailable(),
                    "Insufficient stock. Available: " + inv.getAvailable());
        }

        inv.setAvailable(inv.getAvailable() - quantity);
        inv.setReserved(inv.getReserved() + quantity);
        inventoryRepository.update(inv);

        StockReservation reservation = new StockReservation(productId, orderId, quantity, "ACTIVE");
        reservation = reservationRepository.save(reservation);

        LOG.info("Reserved {} units of product {} for order {}", quantity, productId, orderId);
        return new ReservationResult(true, reservation.getId().toString(), inv.getAvailable(), null);
    }

    @Transactional
    public ReleaseResult releaseStock(String reservationId) {
        UUID resId;
        try {
            resId = UUID.fromString(reservationId);
        } catch (IllegalArgumentException e) {
            return new ReleaseResult(false, 0);
        }

        Optional<StockReservation> resOpt = reservationRepository.findById(resId);
        if (resOpt.isEmpty() || !"ACTIVE".equals(resOpt.get().getStatus())) {
            return new ReleaseResult(false, 0);
        }

        StockReservation reservation = resOpt.get();
        reservation.setStatus("RELEASED");
        reservationRepository.update(reservation);

        Optional<Inventory> invOpt = inventoryRepository.findByProductId(reservation.getProductId());
        if (invOpt.isPresent()) {
            Inventory inv = invOpt.get();
            inv.setAvailable(inv.getAvailable() + reservation.getQuantity());
            inv.setReserved(inv.getReserved() - reservation.getQuantity());
            inventoryRepository.update(inv);
        }

        LOG.info("Released reservation {}", reservationId);
        return new ReleaseResult(true, reservation.getQuantity());
    }

    public record ReservationResult(boolean success, String reservationId, int remainingAvailable, String errorMessage) {}
    public record ReleaseResult(boolean success, int releasedQuantity) {}
}
