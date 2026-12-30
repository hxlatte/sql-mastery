export interface Dataset {
  name: string
  description: string
  sql: string
  /** Changes applied to the sample data to build the hidden test cases. */
  variants: [string, string]
}

export const datasets: Record<string, Dataset> = {
  company: {
    name: 'Company HR',
    description: 'Departments, employees, managers, projects and assignments.',
    sql: `
CREATE TABLE departments (dept_id INTEGER PRIMARY KEY, dept_name TEXT NOT NULL UNIQUE, location TEXT);
CREATE TABLE employees (emp_id INTEGER PRIMARY KEY, name TEXT NOT NULL, dept_id INTEGER REFERENCES departments(dept_id), manager_id INTEGER REFERENCES employees(emp_id), job_title TEXT, salary INTEGER NOT NULL, bonus INTEGER, hire_date TEXT, email TEXT);
CREATE TABLE projects (project_id INTEGER PRIMARY KEY, project_name TEXT, dept_id INTEGER REFERENCES departments(dept_id), budget INTEGER, start_date TEXT, end_date TEXT);
CREATE TABLE assignments (emp_id INTEGER REFERENCES employees(emp_id), project_id INTEGER REFERENCES projects(project_id), role TEXT, hours INTEGER, PRIMARY KEY (emp_id, project_id));
INSERT INTO departments VALUES (1,'Engineering','Bangalore'),(2,'Sales','Mumbai'),(3,'Marketing','Delhi'),(4,'HR','Pune'),(5,'Finance','Mumbai'),(6,'Research','Hyderabad');
INSERT INTO employees VALUES
(1,'Asha Rao',1,NULL,'Director',210000,30000,'2016-03-14','asha.rao@acme.test'),
(2,'Vikram Shah',1,1,'Engineering Manager',165000,20000,'2017-07-03','vikram.shah@acme.test'),
(3,'Neha Iyer',1,2,'Senior Engineer',172000,NULL,'2018-07-19','neha.iyer@acme.test'),
(4,'Rahul Menon',1,2,'Engineer',120000,8000,'2020-01-06','rahul.menon@acme.test'),
(5,'Priya Nair',1,2,'Engineer',120000,NULL,'2021-03-22','priya.nair@acme.test'),
(6,'Arjun Das',1,2,'Engineer',98000,5000,'2022-08-01','arjun.das@acme.test'),
(7,'Sara Khan',2,1,'Sales Manager',140000,25000,'2018-11-12','sara.khan@acme.test'),
(8,'Dev Patel',2,7,'Sales Executive',76000,12000,'2020-03-09','dev.patel@acme.test'),
(9,'Meera Joshi',2,7,'Sales Executive',82000,NULL,'2021-11-15','meera.joshi@acme.test'),
(10,'Karan Gill',2,7,'Sales Associate',54000,4000,'2023-02-20',NULL),
(11,'Isha Verma',3,1,'Marketing Manager',130000,15000,'2019-05-27','isha.verma@acme.test'),
(12,'Rohan Bose',3,11,'Content Lead',88000,NULL,'2021-05-10','rohan.bose@acme.test'),
(13,'Tara Sen',4,1,'HR Manager',105000,9000,'2017-03-01','tara.sen@acme.test'),
(14,'Imran Ali',4,13,'Recruiter',62000,NULL,'2022-06-13','imran.ali@acme.test'),
(15,'Nikhil Jain',5,1,'Finance Manager',150000,18000,'2016-11-28','nikhil.jain@acme.test'),
(16,'Ananya Roy',5,15,'Analyst',92000,7000,'2020-09-07','ananya.roy@acme.test'),
(17,'Farhan Qureshi',1,2,'Engineer',105000,6000,'2023-07-10','farhan.q@acme.test'),
(18,'Lina Thomas',NULL,1,'Consultant',99000,NULL,'2024-01-15','lina.thomas@acme.test');
INSERT INTO projects VALUES (101,'Atlas',1,500000,'2023-01-10',NULL),(102,'Beacon',1,250000,'2023-06-01','2024-02-28'),(103,'Campaign X',3,90000,'2024-01-05','2024-06-30'),(104,'Ledger',5,180000,'2024-03-15',NULL),(105,'Outreach',2,60000,'2024-04-01',NULL),(106,'Moonshot',6,750000,'2024-05-20',NULL);
INSERT INTO assignments VALUES (2,101,'Lead',120),(3,101,'Developer',310),(4,101,'Developer',280),(5,102,'Developer',200),(6,102,'Tester',150),(3,102,'Reviewer',40),(17,101,'Developer',90),(12,103,'Writer',160),(11,103,'Lead',60),(16,104,'Analyst',220),(8,105,'Member',130),(9,105,'Member',175),(3,104,'Advisor',20);`,
    variants: [
      `INSERT INTO departments VALUES (7,'Legal','Chennai');
INSERT INTO employees VALUES (19,'Omar Sheikh',7,1,'Counsel',175000,11000,'2019-03-18','omar.s@acme.test'),(20,'Divya Kapoor',2,7,'Sales Executive',155000,NULL,'2022-03-02','divya.k@acme.test'),(21,'Aman Sethi',3,11,'Designer',131000,3000,'2020-07-21',NULL),(22,'Aditi Kulkarni',1,2,'Engineer',172000,4000,'2024-03-05','aditi.k@acme.test');
INSERT INTO assignments VALUES (22,106,'Developer',50),(19,104,'Advisor',35);`,
      `UPDATE employees SET salary = salary + (emp_id % 5) * 3000;
UPDATE employees SET bonus = 2000 WHERE emp_id IN (5, 14);
INSERT INTO employees VALUES (23,'Zoya Mirza',6,1,'Scientist',115000,NULL,'2021-07-30','zoya.m@acme.test'),(24,'Sam Dsouza',4,13,'Recruiter',62000,1000,'2023-11-02','sam.d@acme.test');
INSERT INTO projects VALUES (107,'Nimbus',4,40000,'2024-07-01',NULL);
INSERT INTO assignments VALUES (23,106,'Lead',300),(14,107,'Member',80);`,
    ],
  },
  shop: {
    name: 'Online Store',
    description: 'Customers, products, orders and order line items.',
    sql: `
CREATE TABLE customers (customer_id INTEGER PRIMARY KEY, name TEXT NOT NULL, city TEXT, country TEXT, signup_date TEXT, referred_by INTEGER REFERENCES customers(customer_id));
CREATE TABLE products (product_id INTEGER PRIMARY KEY, name TEXT NOT NULL, category TEXT, price REAL NOT NULL, stock INTEGER NOT NULL);
CREATE TABLE orders (order_id INTEGER PRIMARY KEY, customer_id INTEGER REFERENCES customers(customer_id), order_date TEXT NOT NULL, status TEXT NOT NULL);
CREATE TABLE order_items (order_id INTEGER REFERENCES orders(order_id), product_id INTEGER REFERENCES products(product_id), quantity INTEGER NOT NULL, unit_price REAL NOT NULL, PRIMARY KEY (order_id, product_id));
INSERT INTO customers VALUES (1,'Aarav','Mumbai','India','2023-01-15',NULL),(2,'Bella','London','UK','2023-02-03',1),(3,'Chen','Singapore','Singapore','2023-02-20',1),(4,'Diya','Delhi','India','2023-04-11',NULL),(5,'Ethan','New York','USA','2023-05-30',2),(6,'Fatima','Dubai','UAE','2023-07-08',NULL),(7,'Gaurav','Mumbai','India','2023-09-19',4),(8,'Hana','Tokyo','Japan','2024-01-02',NULL);
INSERT INTO products VALUES (1,'Laptop','Electronics',65000,12),(2,'Headphones','Electronics',3500,40),(3,'Desk Chair','Furniture',8200,15),(4,'Notebook','Stationery',120,500),(5,'Backpack','Accessories',1800,60),(6,'Monitor','Electronics',14500,0);
INSERT INTO orders VALUES (1001,1,'2024-01-05','delivered'),(1002,2,'2024-01-18','delivered'),(1003,1,'2024-02-02','delivered'),(1004,3,'2024-02-14','cancelled'),(1005,4,'2024-02-27','delivered'),(1006,1,'2024-03-03','delivered'),(1007,5,'2024-03-21','shipped'),(1008,2,'2024-04-09','delivered'),(1009,7,'2024-04-25','delivered'),(1010,4,'2024-05-06','pending'),(1011,3,'2024-05-17','delivered'),(1012,1,'2024-06-12','delivered');
INSERT INTO order_items VALUES (1001,1,1,65000),(1001,2,2,3500),(1002,3,1,8200),(1003,4,10,120),(1003,5,1,1800),(1004,6,1,14500),(1005,2,1,3400),(1005,4,5,120),(1006,3,2,8000),(1007,1,1,64000),(1008,2,1,3500),(1008,5,2,1700),(1009,4,20,110),(1010,6,2,14500),(1011,5,1,1800),(1011,2,3,3300),(1012,6,1,14000);`,
    variants: [
      `INSERT INTO customers VALUES (9,'Ivan','Delhi','India','2024-02-10',7),(10,'Julia','London','UK','2024-03-12',NULL);
INSERT INTO products VALUES (7,'Lamp','Furniture',950,25);
INSERT INTO orders VALUES (1013,9,'2024-03-08','delivered'),(1014,6,'2024-06-30','delivered'),(1015,9,'2024-07-04','delivered');
INSERT INTO order_items VALUES (1013,1,2,63000),(1014,3,4,7900),(1014,7,6,900),(1015,7,1,950);`,
      `INSERT INTO customers VALUES (11,'Kabir','Pune','India','2023-09-01',1);
INSERT INTO orders VALUES (1016,11,'2024-01-29','delivered'),(1017,11,'2024-01-30','delivered'),(1018,5,'2024-04-02','cancelled');
INSERT INTO order_items VALUES (1016,1,1,66000),(1016,6,3,14200),(1017,3,1,8100),(1018,2,5,3200);
UPDATE products SET stock = 0 WHERE product_id = 3;`,
    ],
  },
  activity: {
    name: 'App Activity',
    description: 'Users, daily logins and in-app purchases.',
    sql: `
CREATE TABLE users (user_id INTEGER PRIMARY KEY, username TEXT NOT NULL UNIQUE, plan TEXT, joined_on TEXT);
CREATE TABLE logins (user_id INTEGER REFERENCES users(user_id), login_date TEXT NOT NULL);
CREATE TABLE purchases (purchase_id INTEGER PRIMARY KEY, user_id INTEGER REFERENCES users(user_id), purchase_date TEXT NOT NULL, amount INTEGER NOT NULL);
INSERT INTO users VALUES (1,'maya','pro','2024-01-01'),(2,'leo','free','2024-01-03'),(3,'nina','pro','2024-02-10'),(4,'omar','free','2024-02-15'),(5,'ravi','team','2024-03-01');
INSERT INTO logins VALUES (1,'2024-03-01'),(1,'2024-03-02'),(1,'2024-03-03'),(1,'2024-03-03'),(1,'2024-03-06'),(1,'2024-03-07'),(2,'2024-03-02'),(2,'2024-03-04'),(2,'2024-03-06'),(3,'2024-03-05'),(3,'2024-03-06'),(3,'2024-03-07'),(3,'2024-03-08'),(4,'2024-02-28'),(4,'2024-02-29'),(4,'2024-03-01'),(5,'2024-03-10');
INSERT INTO purchases VALUES (1,1,'2024-01-10',500),(2,2,'2024-01-11',200),(3,1,'2024-01-11',300),(4,1,'2024-02-05',700),(5,3,'2024-02-12',1200),(6,3,'2024-02-13',400),(7,3,'2024-02-14',100),(8,2,'2024-03-01',900),(9,4,'2024-03-15',250),(10,1,'2024-03-20',1500),(11,5,'2024-04-02',800),(12,2,'2024-04-03',150),(13,5,'2024-04-03',650);`,
    variants: [
      `INSERT INTO users VALUES (6,'zara','pro','2024-03-05');
INSERT INTO logins VALUES (6,'2024-03-11'),(6,'2024-03-12'),(6,'2024-03-13'),(6,'2024-03-14'),(6,'2024-03-15'),(5,'2024-03-11'),(5,'2024-03-12');
INSERT INTO purchases VALUES (14,6,'2024-04-20',2000),(15,6,'2024-04-21',100),(16,4,'2024-05-02',3000);`,
      `INSERT INTO logins VALUES (2,'2024-03-05'),(2,'2024-03-07'),(5,'2024-03-31'),(5,'2024-04-01'),(5,'2024-04-02');
INSERT INTO purchases VALUES (14,4,'2024-03-16',900),(15,1,'2024-05-09',50),(16,3,'2024-05-10',5000);`,
    ],
  },
  school: {
    name: 'University',
    description: 'Students, courses and enrolments with scores.',
    sql: `
CREATE TABLE students (student_id INTEGER PRIMARY KEY, name TEXT NOT NULL, city TEXT, age INTEGER, batch TEXT);
CREATE TABLE courses (course_id INTEGER PRIMARY KEY, title TEXT NOT NULL, instructor TEXT, credits INTEGER);
CREATE TABLE enrollments (student_id INTEGER REFERENCES students(student_id), course_id INTEGER REFERENCES courses(course_id), score INTEGER, enrolled_on TEXT, PRIMARY KEY (student_id, course_id));
INSERT INTO students VALUES (1,'Aisha','Hyderabad',20,'CSE'),(2,'Bharat','Chennai',21,'CSE'),(3,'Carol','Pune',19,'ECE'),(4,'Dinesh','Hyderabad',22,'MECH'),(5,'Esha','Delhi',20,'CSE'),(6,'Feroz','Chennai',23,'ECE'),(7,'Gita','Pune',21,'MECH');
INSERT INTO courses VALUES (1,'Databases','Dr. Rao',4),(2,'Algorithms','Dr. Sen',4),(3,'Operating Systems','Dr. Rao',3),(4,'Networks','Dr. Paul',3),(5,'Ethics','Dr. Kim',2);
INSERT INTO enrollments VALUES (1,1,91,'2024-01-08'),(1,2,85,'2024-01-08'),(1,3,78,'2024-01-09'),(2,1,67,'2024-01-09'),(2,2,72,'2024-01-10'),(3,1,88,'2024-01-10'),(3,4,NULL,'2024-02-01'),(4,3,45,'2024-02-02'),(5,1,95,'2024-02-05'),(5,2,89,'2024-02-05'),(5,3,92,'2024-02-06'),(5,4,81,'2024-02-07'),(6,2,38,'2024-02-08');`,
    variants: [
      `INSERT INTO students VALUES (8,'Harsh','Delhi',19,'CSE'),(9,'Ira','Mumbai',24,'ECE');
INSERT INTO enrollments VALUES (8,1,99,'2024-03-01'),(8,2,55,'2024-03-01'),(8,3,63,'2024-03-02'),(8,4,70,'2024-03-02'),(8,5,88,'2024-03-03'),(7,5,35,'2024-03-04');`,
      `UPDATE enrollments SET score = score - 3 WHERE score > 80;
UPDATE enrollments SET score = 74 WHERE student_id = 3 AND course_id = 4;
INSERT INTO students VALUES (10,'Jai','Kochi',20,'CIVIL');
INSERT INTO enrollments VALUES (10,4,NULL,'2024-03-09'),(4,1,93,'2024-03-10'),(7,2,61,'2024-03-11');`,
    ],
  },
  bank: {
    name: 'Retail Bank',
    description: 'Accounts and their deposit / withdrawal transactions.',
    sql: `
CREATE TABLE accounts (account_id INTEGER PRIMARY KEY, holder TEXT NOT NULL, branch TEXT, acc_type TEXT, balance INTEGER NOT NULL CHECK (balance >= 0), opened_on TEXT);
CREATE TABLE transactions (txn_id INTEGER PRIMARY KEY, account_id INTEGER NOT NULL REFERENCES accounts(account_id), txn_date TEXT NOT NULL, txn_type TEXT NOT NULL CHECK (txn_type IN ('deposit','withdrawal')), amount INTEGER NOT NULL CHECK (amount > 0));
INSERT INTO accounts VALUES (1,'Ritu','Central','savings',52000,'2021-04-12'),(2,'Sahil','Central','current',8000,'2022-01-20'),(3,'Tina','North','savings',120000,'2019-09-05'),(4,'Uday','North','savings',0,'2023-03-18'),(5,'Vani','South','current',43000,'2020-12-01'),(6,'Wasim','South','savings',15000,'2024-01-09');
INSERT INTO transactions VALUES (1,1,'2024-01-03','deposit',20000),(2,1,'2024-01-15','withdrawal',5000),(3,2,'2024-01-16','deposit',8000),(4,3,'2024-01-20','deposit',50000),(5,1,'2024-02-02','deposit',12000),(6,3,'2024-02-11','withdrawal',30000),(7,5,'2024-02-14','deposit',9000),(8,2,'2024-02-25','withdrawal',6000),(9,5,'2024-03-01','withdrawal',4000),(10,3,'2024-03-08','deposit',25000),(11,1,'2024-03-19','withdrawal',10000),(12,6,'2024-03-22','deposit',15000),(13,5,'2024-04-05','deposit',11000),(14,3,'2024-04-12','withdrawal',95000);`,
    variants: [
      `INSERT INTO accounts VALUES (7,'Yash','East','savings',250000,'2018-06-22');
INSERT INTO transactions VALUES (15,7,'2024-01-31','deposit',150000),(16,7,'2024-04-28','withdrawal',70000),(17,4,'2024-05-02','deposit',3000),(18,2,'2024-05-03','deposit',60000);`,
      `INSERT INTO accounts VALUES (8,'Zubin','Central','current',9000,'2023-08-14');
INSERT INTO transactions VALUES (19,8,'2024-02-29','deposit',9000),(20,6,'2024-03-23','withdrawal',14000),(21,6,'2024-03-24','withdrawal',500),(22,1,'2024-05-30','deposit',90000);
UPDATE accounts SET balance = balance + 1000 WHERE branch = 'North';`,
    ],
  },
  raw: {
    name: 'Messy Data',
    description: 'Duplicate contacts and an un-normalised sales sheet.',
    sql: `
CREATE TABLE contacts (id INTEGER PRIMARY KEY, name TEXT, email TEXT, phone TEXT);
CREATE TABLE sales_raw (sale_id INTEGER PRIMARY KEY, customer_name TEXT, customer_city TEXT, product_name TEXT, category TEXT, unit_price INTEGER, quantity INTEGER);
INSERT INTO contacts VALUES (1,'Anil','anil@mail.test','98100'),(2,'Bina','bina@mail.test','98200'),(3,'Anil K','anil@mail.test','98100'),(4,'Chirag','chirag@mail.test',NULL),(5,'Bina','bina@mail.test','98200'),(6,'Deepa','deepa@mail.test','98400'),(7,'Anil','anil@mail.test','98111'),(8,'Elan',NULL,'98500');
INSERT INTO sales_raw VALUES (1,'Aarav','Mumbai','Pen','Stationery',20,10),(2,'Bella','London','Mug','Kitchen',250,2),(3,'Aarav','Mumbai','Mug','Kitchen',250,1),(4,'Chen','Singapore','Pen','Stationery',20,5),(5,'Bella','London','Lamp','Home',900,1),(6,'Aarav','Mumbai','Lamp','Home',900,3);`,
    variants: [
      `INSERT INTO contacts VALUES (9,'Deepa R','deepa@mail.test','98400'),(10,'Farah','farah@mail.test','98600'),(11,'Elan',NULL,'98500');
INSERT INTO sales_raw VALUES (7,'Diya','Delhi','Pen','Stationery',20,7),(8,'Chen','Singapore','Plate','Kitchen',150,4);`,
      `INSERT INTO contacts VALUES (12,'Chirag','chirag@mail.test','98300'),(13,'Gopi','gopi@mail.test','98700'),(14,'Gopi','gopi@mail.test','98700');
INSERT INTO sales_raw VALUES (9,'Ethan','Boston','Chair','Home',3000,2),(10,'Bella','London','Pen','Stationery',20,12);`,
    ],
  },
  security: {
    name: 'Login Audit',
    description: 'Application accounts and a log of raw login form input.',
    sql: `
CREATE TABLE app_users (id INTEGER PRIMARY KEY, username TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, role TEXT NOT NULL, active INTEGER NOT NULL);
CREATE TABLE login_log (id INTEGER PRIMARY KEY, username_input TEXT NOT NULL, ip TEXT, attempted_at TEXT, success INTEGER);
INSERT INTO app_users VALUES (1,'admin','h_9f2a','admin',1),(2,'kiran','h_11bc','user',1),(3,'latha','h_77de','user',0),(4,'manoj','h_a0c4','editor',1),(5,'o''brien','h_c3c3','user',1);
INSERT INTO login_log VALUES (1,'kiran','10.0.0.5','2024-05-01 09:00',1),(2,'admin'' --','203.0.113.9','2024-05-01 09:02',1),(3,''' OR 1=1 --','203.0.113.9','2024-05-01 09:03',0),(4,'latha','10.0.0.7','2024-05-01 10:15',0),(5,'manoj','10.0.0.8','2024-05-02 08:30',1),(6,'x''; DROP TABLE app_users; --','198.51.100.4','2024-05-02 11:45',0),(7,'o''brien','10.0.0.9','2024-05-02 12:00',1),(8,'admin','203.0.113.9','2024-05-03 01:10',0),(9,'admin','203.0.113.9','2024-05-03 01:11',0),(10,'admin','203.0.113.9','2024-05-03 01:12',0),(11,''' UNION SELECT password_hash FROM app_users --','198.51.100.4','2024-05-03 02:00',0);`,
    variants: [
      `INSERT INTO app_users VALUES (6,'nora','h_5e5e','admin',0);
INSERT INTO login_log VALUES (12,'nora','10.0.0.3','2024-05-04 09:00',0),(13,'1'' OR ''1''=''1','192.0.2.77','2024-05-04 09:05',0),(14,'nora','10.0.0.3','2024-05-04 09:06',0),(15,'nora','10.0.0.3','2024-05-04 09:07',0);`,
      `INSERT INTO app_users VALUES (7,'pavan','h_0d0d','user',1);
INSERT INTO login_log VALUES (12,'pavan','10.0.0.4','2024-05-04 10:00',1),(13,'admin'' #','192.0.2.50','2024-05-04 10:01',0),(14,'kiran','203.0.113.9','2024-05-04 10:02',0),(15,'kiran','203.0.113.9','2024-05-04 10:03',0),(16,'kiran','203.0.113.9','2024-05-04 10:04',0);`,
    ],
  },
}
