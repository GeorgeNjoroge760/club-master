package com.clubmaster.service;

import com.clubmaster.dto.OrderRequest;
import com.clubmaster.entity.*;
import com.clubmaster.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

@Service
public class OrderService {

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private OrderItemRepository orderItemRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private ReceiptRepository receiptRepository;

    @Autowired
    private SaleRepository saleRepository;

    @Autowired
    private LoyaltyPointsRepository loyaltyPointsRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ProductService productService;

    @Transactional
    public Order placeOrder(OrderRequest request, User customer) {
        String orderNumber = generateOrderNumber();

        Order order = Order.builder()
                .orderNumber(orderNumber)
                .customer(customer)
                .totalAmount(0.0)
                .status("PENDING")
                .orderType(request.getOrderType())
                .tableNumber(request.getTableNumber())
                .notes(request.getNotes())
                .build();
        order = orderRepository.save(order);

        double totalAmount = 0;
        List<OrderItem> orderItems = new ArrayList<>();

        for (OrderRequest.OrderItemRequest itemReq : request.getItems()) {
            Product product = productRepository.findById(itemReq.getProductId())
                    .orElseThrow(() -> new RuntimeException("Product not found"));

            if (product.getStockQuantity() < itemReq.getQuantity()) {
                throw new RuntimeException("Insufficient stock for: " + product.getName());
            }

            double subtotal = product.getPrice() * itemReq.getQuantity();
            totalAmount += subtotal;

            OrderItem orderItem = OrderItem.builder()
                    .order(order)
                    .product(product)
                    .quantity(itemReq.getQuantity())
                    .unitPrice(product.getPrice())
                    .subtotal(subtotal)
                    .build();
            orderItems.add(orderItem);
        }

        orderItemRepository.saveAll(orderItems);
        order.setTotalAmount(totalAmount);

        if (request.getPaymentMethod() != null && !request.getPaymentMethod().isEmpty()) {
            Payment payment = Payment.builder()
                    .paymentNumber(generatePaymentNumber())
                    .order(order)
                    .customer(customer)
                    .amount(totalAmount)
                    .paymentMethod(request.getPaymentMethod())
                    .paymentStatus("PENDING")
                    .build();
            paymentRepository.save(payment);
        }

        Notification notification = Notification.builder()
                .title("New Order Received")
                .message("Customer: " + customer.getFullName() + "\nOrder Number: " + orderNumber + "\nTotal Amount: KES " + String.format("%.2f", totalAmount))
                .type("ORDER")
                .referenceType("ORDER")
                .referenceId(orderNumber)
                .isGlobal(true)
                .build();
        notificationRepository.save(notification);

        return orderRepository.save(order);
    }

    public List<Order> getAllOrders() {
        return orderRepository.findAllByOrderByCreatedAtDesc();
    }

    public Order getOrderByNumber(String orderNumber) {
        return orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new RuntimeException("Order not found"));
    }

    public List<Order> getCustomerOrders(Integer customerId) {
        return orderRepository.findByCustomerIdOrderByCreatedAtDesc(customerId);
    }

    public List<OrderItem> getOrderItems(Integer orderId) {
        return orderItemRepository.findByOrderId(orderId);
    }

    @Transactional
    public Order updateOrderStatus(String orderNumber, String status, User user) {
        Order order = getOrderByNumber(orderNumber);
        order.setStatus(status);

        if ("DELIVERED".equalsIgnoreCase(status)) {
            List<OrderItem> items = orderItemRepository.findByOrderId(order.getId());
            for (OrderItem item : items) {
                productService.deductStock(item.getProduct().getId(), item.getQuantity(), user);
            }

            Payment payment = paymentRepository.findByOrderId(order.getId()).stream()
                    .findFirst().orElse(null);
            if (payment != null) {
                payment.setPaymentStatus("COMPLETED");
                payment.setPaidAt(LocalDateTime.now());
                paymentRepository.save(payment);
            }

            String receiptNumber = generateReceiptNumber();
            StringBuilder itemsStr = new StringBuilder();
            for (OrderItem item : items) {
                itemsStr.append(item.getProduct().getName())
                        .append(" x").append(item.getQuantity())
                        .append(" @ KES ").append(String.format("%.2f", item.getUnitPrice()))
                        .append(" = KES ").append(String.format("%.2f", item.getSubtotal()))
                        .append("\n");
            }

            Receipt receipt = Receipt.builder()
                    .receiptNumber(receiptNumber)
                    .order(order)
                    .customer(order.getCustomer())
                    .items(itemsStr.toString())
                    .totalAmount(order.getTotalAmount())
                    .paymentMethod(payment != null ? payment.getPaymentMethod() : "CASH")
                    .paymentStatus("PAID")
                    .build();
            receiptRepository.save(receipt);

            Sale sale = Sale.builder()
                    .saleNumber(generateSaleNumber())
                    .order(order)
                    .customer(order.getCustomer())
                    .productsSold(itemsStr.toString())
                    .quantity(items.size())
                    .totalAmount(order.getTotalAmount())
                    .paymentMethod(payment != null ? payment.getPaymentMethod() : "CASH")
                    .saleDate(LocalDateTime.now())
                    .build();
            saleRepository.save(sale);

            User customer = order.getCustomer();
            int pointsEarned = (int) (order.getTotalAmount() / 100);
            if (pointsEarned > 0) {
                LoyaltyPoints lp = LoyaltyPoints.builder()
                        .user(customer)
                        .points(pointsEarned)
                        .type("EARNED")
                        .referenceType("ORDER")
                        .referenceId(orderNumber)
                        .description("Points earned from order " + orderNumber)
                        .build();
                loyaltyPointsRepository.save(lp);

                customer.setLoyaltyPoints(customer.getLoyaltyPoints() + pointsEarned);
                customer.setTotalSpent(customer.getTotalSpent() + order.getTotalAmount());
                userRepository.save(customer);
            }
        }

        if ("CANCELLED".equalsIgnoreCase(status)) {
            Payment payment = paymentRepository.findByOrderId(order.getId()).stream()
                    .findFirst().orElse(null);
            if (payment != null) {
                payment.setPaymentStatus("CANCELLED");
                paymentRepository.save(payment);
            }
        }

        return orderRepository.save(order);
    }

    public long getOrderCountByStatus(String status) {
        return orderRepository.countByStatus(status);
    }

    public List<Object[]> getTopSellingProducts() {
        return orderItemRepository.findTopSellingProducts();
    }

    private String generateOrderNumber() {
        return "ORD-" + LocalDate.now().getYear() + "-" + String.format("%04d",
                orderRepository.findAll().size() + 1);
    }

    private String generatePaymentNumber() {
        return "PAY-" + LocalDate.now().getYear() + "-" + String.format("%04d",
                paymentRepository.findAll().size() + 1);
    }

    private String generateReceiptNumber() {
        return "RCT-" + LocalDate.now().getYear() + "-" + String.format("%04d",
                receiptRepository.findAll().size() + 1);
    }

    private String generateSaleNumber() {
        return "SAL-" + LocalDate.now().getYear() + "-" + String.format("%04d",
                saleRepository.findAll().size() + 1);
    }
}
