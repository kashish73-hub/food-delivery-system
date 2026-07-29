-- Create database
CREATE DATABASE IF NOT EXISTS food_delivery;
USE food_delivery;

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    address TEXT,
    role ENUM('user', 'admin') DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Restaurants table
CREATE TABLE IF NOT EXISTS restaurants (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    image VARCHAR(255),
    address TEXT,
    rating DECIMAL(3,2) DEFAULT 0.00,
    delivery_time VARCHAR(50),
    cuisine VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Categories table
CREATE TABLE IF NOT EXISTS categories (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(50) NOT NULL UNIQUE
);

-- Foods table
CREATE TABLE IF NOT EXISTS foods (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    image VARCHAR(255),
    is_veg BOOLEAN DEFAULT TRUE,
    category_id INT,
    restaurant_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
    FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
);

-- Cart table
CREATE TABLE IF NOT EXISTS cart (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    food_id INT NOT NULL,
    quantity INT DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (food_id) REFERENCES foods(id) ON DELETE CASCADE,
    UNIQUE KEY unique_cart_item (user_id, food_id)
);

-- Orders table
CREATE TABLE IF NOT EXISTS orders (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    address TEXT NOT NULL,
    payment_method VARCHAR(50) DEFAULT 'online',
    status ENUM('pending', 'accepted', 'preparing', 'out_for_delivery', 'delivered', 'cancelled') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Order items table
CREATE TABLE IF NOT EXISTS order_items (
    id INT PRIMARY KEY AUTO_INCREMENT,
    order_id INT NOT NULL,
    food_id INT NOT NULL,
    quantity INT NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (food_id) REFERENCES foods(id) ON DELETE CASCADE
);

-- Insert sample categories
INSERT INTO categories (name) VALUES 
('Pizza'), ('Burger'), ('Biryani'), ('Dosa'), 
('Chinese'), ('Italian'), ('Dessert'), ('Beverages');

-- Insert sample restaurants
INSERT INTO restaurants (name, image, address, rating, delivery_time, cuisine) VALUES 
('Pizza Palace', 'pizza_palace.jpg', '123 Main St, New York', 4.5, '30-40 min', 'Pizza, Italian'),
('Burger King', 'burger_king.jpg', '456 Oak Ave, Los Angeles', 4.2, '20-30 min', 'Burgers, American'),
('Biryani House', 'biryani_house.jpg', '789 Maple Rd, Chicago', 4.7, '35-45 min', 'Biryani, Indian'),
('Dosa Corner', 'dosa_corner.jpg', '321 Pine St, San Francisco', 4.3, '15-25 min', 'South Indian'),
('China Wok', 'china_wok.jpg', '654 Elm Blvd, Miami', 4.1, '25-35 min', 'Chinese, Asian');

-- Insert sample foods
INSERT INTO foods (name, description, price, image, is_veg, category_id, restaurant_id) VALUES 
('Margherita Pizza', 'Classic tomato sauce, mozzarella, basil', 299.00, 'margherita.jpg', 1, 1, 1),
('Pepperoni Pizza', 'Tomato sauce, mozzarella, pepperoni', 399.00, 'pepperoni.jpg', 0, 1, 1),
('Veg Burger', 'Fresh vegetables, cheese, special sauce', 199.00, 'veg_burger.jpg', 1, 2, 2),
('Chicken Burger', 'Grilled chicken, lettuce, mayo', 299.00, 'chicken_burger.jpg', 0, 2, 2),
('Chicken Biryani', 'Spiced basmati rice with chicken', 349.00, 'chicken_biryani.jpg', 0, 3, 3),
('Mutton Biryani', 'Tender mutton with aromatic rice', 399.00, 'mutton_biryani.jpg', 0, 3, 3),
('Masala Dosa', 'Crispy dosa with spicy potato filling', 199.00, 'masala_dosa.jpg', 1, 4, 4),
('Plain Dosa', 'Classic crispy dosa', 149.00, 'plain_dosa.jpg', 1, 4, 4),
('Fried Rice', 'Wok-tossed rice with vegetables', 249.00, 'fried_rice.jpg', 1, 5, 5),
('Gobi Manchurian', 'Crispy cauliflower in spicy sauce', 279.00, 'gobi_manchurian.jpg', 1, 5, 5),
('Chocolate Cake', 'Rich chocolate cake with ganache', 299.00, 'chocolate_cake.jpg', 1, 7, 1),
('Cold Coffee', 'Fresh brewed coffee with ice cream', 149.00, 'cold_coffee.jpg', 1, 8, 4);

-- Create indexes
CREATE INDEX idx_foods_category ON foods(category_id);
CREATE INDEX idx_foods_restaurant ON foods(restaurant_id);
CREATE INDEX idx_cart_user ON cart(user_id);
CREATE INDEX idx_orders_user ON orders(user_id);
CREATE INDEX idx_order_items_order ON order_items(order_id);

-- Insert sample admin user (password: admin123)
INSERT INTO users (name, email, password, phone, address, role) VALUES 
('Admin', 'admin@fooddelivery.com', '$2a$10$r3pOjyPzV3Fpqx7Fy8CmReO7jXZbVxL5GZgYkE8Nv9XwQpUyMnL6m', '1234567890', 'Admin Office', 'admin');

-- Insert sample user (password: user123)
INSERT INTO users (name, email, password, phone, address, role) VALUES 
('John Doe', 'john@example.com', '$2a$10$r3pOjyPzV3Fpqx7Fy8CmReO7jXZbVxL5GZgYkE8Nv9XwQpUyMnL6m', '9876543210', '123 Main St, City', 'user');

SELECT '✅ Database setup complete!' as Status;