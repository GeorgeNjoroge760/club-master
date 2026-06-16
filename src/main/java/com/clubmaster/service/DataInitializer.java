package com.clubmaster.service;

import com.clubmaster.entity.Category;
import com.clubmaster.entity.Product;
import com.clubmaster.entity.Role;
import com.clubmaster.entity.User;
import com.clubmaster.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataInitializer implements CommandLineRunner {

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        if (roleRepository.count() == 0) {
            roleRepository.save(new Role(null, "SUPER_ADMIN", "Full system access"));
            roleRepository.save(new Role(null, "MANAGER", "Inventory, orders, reports"));
            roleRepository.save(new Role(null, "CASHIER", "Payments, receipts, transactions"));
            roleRepository.save(new Role(null, "WAITER", "Orders and status updates"));
            roleRepository.save(new Role(null, "CUSTOMER", "Place orders, view receipts, reservations"));
        }

        if (userRepository.findByEmail("admin@clubmaster.com").isEmpty()) {
            Role superAdmin = roleRepository.findByName("SUPER_ADMIN").get();
            userRepository.save(User.builder()
                    .fullName("Super Admin")
                    .email("admin@clubmaster.com")
                    .phone("+254700000000")
                    .password(passwordEncoder.encode("admin123"))
                    .role(superAdmin)
                    .loyaltyPoints(0)
                    .totalSpent(0.0)
                    .isActive(true)
                    .build());
        }

        if (userRepository.findByEmail("manager@clubmaster.com").isEmpty()) {
            Role manager = roleRepository.findByName("MANAGER").get();
            userRepository.save(User.builder()
                    .fullName("Manager")
                    .email("manager@clubmaster.com")
                    .phone("+254700000001")
                    .password(passwordEncoder.encode("manager123"))
                    .role(manager)
                    .loyaltyPoints(0)
                    .totalSpent(0.0)
                    .isActive(true)
                    .build());
        }

        if (userRepository.findByEmail("cashier@clubmaster.com").isEmpty()) {
            Role cashier = roleRepository.findByName("CASHIER").get();
            userRepository.save(User.builder()
                    .fullName("Cashier")
                    .email("cashier@clubmaster.com")
                    .phone("+254700000002")
                    .password(passwordEncoder.encode("cashier123"))
                    .role(cashier)
                    .loyaltyPoints(0)
                    .totalSpent(0.0)
                    .isActive(true)
                    .build());
        }

        if (userRepository.findByEmail("waiter@clubmaster.com").isEmpty()) {
            Role waiter = roleRepository.findByName("WAITER").get();
            userRepository.save(User.builder()
                    .fullName("Waiter")
                    .email("waiter@clubmaster.com")
                    .phone("+254700000003")
                    .password(passwordEncoder.encode("waiter123"))
                    .role(waiter)
                    .loyaltyPoints(0)
                    .totalSpent(0.0)
                    .isActive(true)
                    .build());
        }

        if (userRepository.findByEmail("customer@clubmaster.com").isEmpty()) {
            Role customerRole = roleRepository.findByName("CUSTOMER").get();
            userRepository.save(User.builder()
                    .fullName("John Customer")
                    .email("customer@clubmaster.com")
                    .phone("+254700000004")
                    .password(passwordEncoder.encode("customer123"))
                    .role(customerRole)
                    .loyaltyPoints(500)
                    .totalSpent(0.0)
                    .isActive(true)
                    .build());
        }

        if (categoryRepository.count() == 0) {
            categoryRepository.save(new Category(null, "Beer", "Beer and cider drinks", null));
            categoryRepository.save(new Category(null, "Whisky", "Whisky and whiskey drinks", null));
            categoryRepository.save(new Category(null, "Vodka", "Vodka drinks", null));
            categoryRepository.save(new Category(null, "Gin", "Gin drinks", null));
            categoryRepository.save(new Category(null, "Wine", "Wine and champagne", null));
            categoryRepository.save(new Category(null, "Cocktails", "Mixed cocktail drinks", null));
            categoryRepository.save(new Category(null, "Soft Drinks", "Non-alcoholic beverages", null));
            categoryRepository.save(new Category(null, "Energy Drinks", "Energy and functional drinks", null));
        }

        if (productRepository.count() == 0) {
            Category beer = categoryRepository.findByName("Beer").get();
            Category whisky = categoryRepository.findByName("Whisky").get();
            Category vodka = categoryRepository.findByName("Vodka").get();
            Category gin = categoryRepository.findByName("Gin").get();
            Category wine = categoryRepository.findByName("Wine").get();
            Category cocktails = categoryRepository.findByName("Cocktails").get();
            Category soft = categoryRepository.findByName("Soft Drinks").get();
            Category energy = categoryRepository.findByName("Energy Drinks").get();

            productRepository.save(Product.builder().name("Tusker Lager").category(beer).description("Kenya's favorite beer").price(350.0).stockQuantity(100).minStockLevel(10).isAvailable(true).build());
            productRepository.save(Product.builder().name("Tusker Malt").category(beer).description("Premium malt beer").price(450.0).stockQuantity(80).minStockLevel(10).isAvailable(true).build());
            productRepository.save(Product.builder().name("White Cap").category(beer).description("Classic Kenyan beer").price(300.0).stockQuantity(90).minStockLevel(10).isAvailable(true).build());
            productRepository.save(Product.builder().name("Guinness").category(beer).description("Irish stout beer").price(500.0).stockQuantity(60).minStockLevel(8).isAvailable(true).build());
            productRepository.save(Product.builder().name("Heineken").category(beer).description("Premium Dutch beer").price(450.0).stockQuantity(70).minStockLevel(10).isAvailable(true).build());

            productRepository.save(Product.builder().name("Johnnie Walker Black Label").category(whisky).description("Premium blended Scotch whisky").price(2500.0).stockQuantity(30).minStockLevel(5).isAvailable(true).build());
            productRepository.save(Product.builder().name("Johnnie Walker Red Label").category(whisky).description("Blended Scotch whisky").price(1500.0).stockQuantity(40).minStockLevel(5).isAvailable(true).build());
            productRepository.save(Product.builder().name("Jameson Irish Whiskey").category(whisky).description("Irish whiskey").price(1800.0).stockQuantity(25).minStockLevel(5).isAvailable(true).build());
            productRepository.save(Product.builder().name("Jack Daniel's").category(whisky).description("Tennessee whiskey").price(2000.0).stockQuantity(35).minStockLevel(5).isAvailable(true).build());

            productRepository.save(Product.builder().name("Smirnoff Red").category(vodka).description("Classic vodka").price(1200.0).stockQuantity(45).minStockLevel(8).isAvailable(true).build());
            productRepository.save(Product.builder().name("Absolut Vodka").category(vodka).description("Swedish vodka").price(1500.0).stockQuantity(30).minStockLevel(5).isAvailable(true).build());
            productRepository.save(Product.builder().name("Grey Goose").category(vodka).description("Premium French vodka").price(3000.0).stockQuantity(15).minStockLevel(3).isAvailable(true).build());

            productRepository.save(Product.builder().name("Gordon's Gin").category(gin).description("London dry gin").price(1000.0).stockQuantity(40).minStockLevel(8).isAvailable(true).build());
            productRepository.save(Product.builder().name("Tanqueray").category(gin).description("Premium gin").price(1800.0).stockQuantity(25).minStockLevel(5).isAvailable(true).build());
            productRepository.save(Product.builder().name("Bombay Sapphire").category(gin).description("Premium gin").price(2000.0).stockQuantity(20).minStockLevel(5).isAvailable(true).build());

            productRepository.save(Product.builder().name("Amarula").category(wine).description("Cream liqueur").price(2500.0).stockQuantity(20).minStockLevel(5).isAvailable(true).build());
            productRepository.save(Product.builder().name("Moët & Chandon").category(wine).description("Premium champagne").price(6000.0).stockQuantity(10).minStockLevel(3).isAvailable(true).build());
            productRepository.save(Product.builder().name("Red Wine - Cabernet Sauvignon").category(wine).description("Full-bodied red wine").price(1800.0).stockQuantity(30).minStockLevel(5).isAvailable(true).build());

            productRepository.save(Product.builder().name("Mojito").category(cocktails).description("Fresh mint mojito").price(800.0).stockQuantity(50).minStockLevel(10).isAvailable(true).build());
            productRepository.save(Product.builder().name("Margarita").category(cocktails).description("Classic margarita").price(900.0).stockQuantity(40).minStockLevel(10).isAvailable(true).build());
            productRepository.save(Product.builder().name("Long Island Iced Tea").category(cocktails).description("Strong mixed cocktail").price(1000.0).stockQuantity(35).minStockLevel(8).isAvailable(true).build());
            productRepository.save(Product.builder().name("Piña Colada").category(cocktails).description("Tropical cocktail").price(850.0).stockQuantity(45).minStockLevel(10).isAvailable(true).build());

            productRepository.save(Product.builder().name("Coca Cola").category(soft).description("Classic cola").price(150.0).stockQuantity(200).minStockLevel(30).isAvailable(true).build());
            productRepository.save(Product.builder().name("Sprite").category(soft).description("Lemon-lime soda").price(150.0).stockQuantity(180).minStockLevel(30).isAvailable(true).build());
            productRepository.save(Product.builder().name("Fanta Orange").category(soft).description("Orange soda").price(150.0).stockQuantity(160).minStockLevel(30).isAvailable(true).build());
            productRepository.save(Product.builder().name("Soda Water").category(soft).description("Carbonated water").price(100.0).stockQuantity(150).minStockLevel(30).isAvailable(true).build());
            productRepository.save(Product.builder().name("Natural Juice").category(soft).description("Fresh fruit juice").price(300.0).stockQuantity(60).minStockLevel(10).isAvailable(true).build());

            productRepository.save(Product.builder().name("Monster Energy").category(energy).description("Energy drink").price(350.0).stockQuantity(80).minStockLevel(15).isAvailable(true).build());
            productRepository.save(Product.builder().name("Red Bull").category(energy).description("Premium energy drink").price(400.0).stockQuantity(70).minStockLevel(15).isAvailable(true).build());
            productRepository.save(Product.builder().name("Burn").category(energy).description("Energy drink").price(300.0).stockQuantity(65).minStockLevel(15).isAvailable(true).build());
        }
    }
}
