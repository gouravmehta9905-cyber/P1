package com.robms.controller;

import com.robms.model.MenuItem;
import com.robms.model.Order;
import com.robms.model.OrderItem;
import com.robms.model.TableEntity;
import com.robms.repository.MenuItemRepository;
import com.robms.repository.OrderRepository;
import com.robms.repository.TableRepository;
import java.math.BigDecimal;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private TableRepository tableRepository;

    @Autowired
    private MenuItemRepository menuItemRepository;

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    @GetMapping
    public List<Order> getAllOrders() {
        return orderRepository.findAll();
    }

    @GetMapping("/active")
    public List<Order> getActiveOrders() {
        return orderRepository.findByStatusNotIn(List.of("billed", "cancelled"));
    }

    @GetMapping("/table/{tableId}/ready")
    public ResponseEntity<Order> getReadyOrderByTable(@PathVariable Long tableId) {
        return orderRepository.findFirstByTableIdAndStatusOrderByOrderTimeDesc(tableId, "ready")
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public Order createOrder(@RequestBody Order order) {
        if (order.getStatus() == null || order.getStatus().isBlank()) {
            order.setStatus("pending");
        }

        if (order.getItems() != null) {
            for (OrderItem item : order.getItems()) {
                if (item.getMenuItem() != null && item.getMenuItem().getId() != null) {
                    MenuItem menuItem = menuItemRepository.findById(item.getMenuItem().getId())
                            .orElseThrow(() -> new IllegalArgumentException("Menu item does not exist: " + item.getMenuItem().getId()));
                    item.setMenuItem(menuItem);
                    if (item.getPriceAtOrderTime() == null) {
                        item.setPriceAtOrderTime(menuItem.getPrice());
                    }
                }
                item.setOrder(order);
            }

            BigDecimal total = order.getItems().stream()
                    .map(item -> item.getPriceAtOrderTime().multiply(new BigDecimal(item.getQuantity())))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            order.setTotalAmount(total);
        }

        if (order.getTable() != null && order.getTable().getId() != null) {
            TableEntity table = tableRepository.findById(order.getTable().getId())
                    .orElseThrow(() -> new IllegalArgumentException("Selected table does not exist"));
            BigDecimal currentBill = table.getCurrentBillAmount() == null
                    ? BigDecimal.ZERO
                    : table.getCurrentBillAmount();
            table.setStatus("occupied");
            table.setCurrentBillAmount(currentBill.add(order.getTotalAmount()));
            TableEntity savedTable = tableRepository.save(table);
            order.setTable(savedTable);
            messagingTemplate.convertAndSend("/topic/tables", savedTable);
        }

        Order savedOrder = orderRepository.save(order);

        // Broadcast the new order to all connected Kitchen Display Systems and Floor Map
        messagingTemplate.convertAndSend("/topic/orders", savedOrder);

        return savedOrder;
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<Order> updateOrderStatus(@PathVariable Long id, @RequestParam String status) {
        return orderRepository.findById(id)
                .map(order -> {
                    order.setStatus(status);
                    Order updatedOrder = orderRepository.save(order);

                    // Clear table only when no active unbilled orders remain
                    if (("billed".equals(status) || "cancelled".equals(status)) && order.getTable() != null) {
                        TableEntity table = order.getTable();
                        List<Order> remaining = orderRepository.findByTableIdAndStatusNotIn(
                                table.getId(), List.of("billed", "cancelled"));
                        if (remaining.isEmpty()) {
                            table.setStatus("available");
                            table.setCurrentBillAmount(BigDecimal.ZERO);
                        } else {
                            BigDecimal remainingBill = remaining.stream()
                                    .map(o -> o.getTotalAmount() == null ? BigDecimal.ZERO : o.getTotalAmount())
                                    .reduce(BigDecimal.ZERO, BigDecimal::add);
                            table.setCurrentBillAmount(remainingBill);
                        }
                        TableEntity savedTable = tableRepository.save(table);
                        messagingTemplate.convertAndSend("/topic/tables", savedTable);
                    }

                    // Broadcast the status change (e.g. 'preparing', 'ready', 'billed')
                    messagingTemplate.convertAndSend("/topic/orders", updatedOrder);

                    return ResponseEntity.ok(updatedOrder);
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
