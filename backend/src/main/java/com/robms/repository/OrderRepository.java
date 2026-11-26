package com.robms.repository;

import com.robms.model.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByStatus(String status);
    List<Order> findByStatusNotIn(List<String> statuses);
    List<Order> findByTableIdAndStatusNot(Long tableId, String status);
    List<Order> findByTableIdAndStatusNotIn(Long tableId, List<String> statuses);
    Optional<Order> findFirstByTableIdAndStatusOrderByOrderTimeDesc(Long tableId, String status);
}
