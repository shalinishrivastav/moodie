create database movie;
use movie;

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    fullname VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create movies table
CREATE TABLE IF NOT EXISTS movies (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    rating DECIMAL(3,1),
    image_url VARCHAR(255),
    release_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create series table
CREATE TABLE IF NOT EXISTS series (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    rating DECIMAL(3,1),
    image_url VARCHAR(255),
    release_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create cartoons table
CREATE TABLE IF NOT EXISTS cartoons (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    rating DECIMAL(3,1),
    image_url VARCHAR(255),
    release_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create limited_time_movies table
CREATE TABLE IF NOT EXISTS limited_time_movies (
    id INT AUTO_INCREMENT PRIMARY KEY,
    movie_id INT,
    days_left INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (movie_id) REFERENCES movies(id)
);

-- Insert sample movies
INSERT INTO movies (title, description, rating, image_url, release_date) VALUES
('The Shawshank Redemption', 'Two imprisoned men bond over a number of years...', 9.5, 'https://via.placeholder.com/200x300', '1994-09-23'),
('The Godfather', 'The aging patriarch of an organized crime dynasty...', 9.4, 'https://via.placeholder.com/200x300', '1972-03-24'),
('The Dark Knight', 'When the menace known as the Joker wreaks havoc...', 9.3, 'https://via.placeholder.com/200x300', '2008-07-18'),
('Pulp Fiction', 'Various interconnected Los Angeles criminals...', 9.2, 'https://via.placeholder.com/200x300', '1994-10-14'),
('Forrest Gump', 'The life journey of a man with low intelligence...', 9.1, 'https://via.placeholder.com/200x300', '1994-06-23');

-- Insert sample series
INSERT INTO series (title, description, rating, image_url, release_date) VALUES
('Breaking Bad', 'A high school chemistry teacher turned methamphetamine manufacturer...', 9.3, 'https://via.placeholder.com/200x300', '2008-01-20'),
('Game of Thrones', 'Nine noble families fight for control over the lands of Westeros...', 9.2, 'https://via.placeholder.com/200x300', '2011-04-17'),
('The Wire', 'The Baltimore drug scene, as seen through the eyes of drug dealers and law enforcement...', 9.1, 'https://via.placeholder.com/200x300', '2002-06-02'),
('Stranger Things', 'When a young boy disappears, his mother and friends must confront terrifying forces...', 9.0, 'https://via.placeholder.com/200x300', '2016-07-15'),
('The Crown', 'Follows the political rivalries and romance of Queen Elizabeth II...', 8.9, 'https://via.placeholder.com/200x300', '2016-11-04');

-- Insert sample cartoons
INSERT INTO cartoons (title, description, rating, image_url, release_date) VALUES
('Avatar: The Last Airbender', 'In a world where people can manipulate the elements...', 9.0, 'https://via.placeholder.com/200x300', '2005-02-21'),
('Rick and Morty', 'An animated series that follows the exploits of a super scientist and his not-so-bright grandson...', 8.9, 'https://via.placeholder.com/200x300', '2013-12-02'),
('SpongeBob SquarePants', 'The adventures of a sea sponge who lives in a pineapple under the sea...', 8.8, 'https://via.placeholder.com/200x300', '1999-05-01'),
('The Simpsons', 'The satiric adventures of a working-class family in the misfit city of Springfield...', 8.7, 'https://via.placeholder.com/200x300', '1989-12-17'),
('Dragon Ball Z', 'The adventures of Goku and his friends as they defend Earth...', 8.6, 'https://via.placeholder.com/200x300', '1989-04-26');

-- Insert limited time movies
INSERT INTO limited_time_movies (movie_id, days_left) VALUES
(1, 2),  -- The Shawshank Redemption
(2, 3),  -- The Godfather
(3, 4);  -- The Dark Knight


SELECT * FROM users;

-- Create subscription plans table
CREATE TABLE IF NOT EXISTS subscription_plans (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  price DECIMAL(6,2) NOT NULL,
  description TEXT,
  features TEXT
);

-- Insert default plans
INSERT INTO subscription_plans (name, price, description, features)
VALUES 
  ('Basic', 9.99, 'Basic streaming plan', 'HD Available, Watch on 1 Device, Unlimited Movies & TV Shows'),
  ('Premium', 14.99, 'Premium streaming plan', 'Ultra HD Available, Watch on 2 Devices, Unlimited Movies & TV Shows'),
  ('Ultimate', 19.99, 'Ultimate streaming plan', '4K + HDR Available, Watch on 4 Devices, Unlimited Movies & TV Shows');

-- Create user subscriptions table
CREATE TABLE IF NOT EXISTS user_subscriptions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  plan_id INT NOT NULL,
  status ENUM('active', 'cancelled', 'expired') DEFAULT 'active',
  start_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  end_date TIMESTAMP NULL,
  payment_method VARCHAR(50),
  last_four VARCHAR(4),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (plan_id) REFERENCES subscription_plans(id)
);

select * from user_subscriptions;


CREATE TABLE IF NOT EXISTS contact_messages (
       id INT AUTO_INCREMENT PRIMARY KEY,
       fullname VARCHAR(100) NOT NULL,
       email VARCHAR(100) NOT NULL,
       subject ENUM('general', 'support', 'billing', 'feedback', 'partnership') NOT NULL,
       message TEXT NOT NULL,
       status ENUM('new', 'read', 'replied') DEFAULT 'new',
       created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
   );
   
   select * from contact_messages;
   
      CREATE TABLE IF NOT EXISTS support_tickets (
     id INT AUTO_INCREMENT PRIMARY KEY,
     fullname VARCHAR(100) NOT NULL,
     email VARCHAR(100) NOT NULL,
     issue_type ENUM('account', 'billing', 'streaming', 'content', 'technical', 'other') NOT NULL,
     device VARCHAR(50),
     description TEXT NOT NULL,
     status ENUM('new', 'in_progress', 'resolved', 'closed') DEFAULT 'new',
     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
     updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
     user_id INT,
     FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
   )
 select * from support_tickets;