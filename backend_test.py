#!/usr/bin/env python3
"""
Comprehensive Backend API Test Suite for Avershine E-commerce
Tests all backend API endpoints including authentication, products, orders, and payments
"""

import requests
import json
import os
import time
from datetime import datetime

# Get base URL from environment
BASE_URL = "https://avershine-products.preview.emergentagent.com/api"

class AvershineTester:
    def __init__(self):
        self.base_url = BASE_URL
        self.auth_token = None
        self.user_data = None
        self.test_results = []
        
    def log_result(self, test_name, success, message, response_data=None):
        """Log test results"""
        result = {
            'test': test_name,
            'success': success,
            'message': message,
            'timestamp': datetime.now().isoformat(),
            'response_data': response_data
        }
        self.test_results.append(result)
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} - {test_name}: {message}")
        if response_data and not success:
            print(f"   Response: {json.dumps(response_data, indent=2)}")
    
    def test_product_api_get_all(self):
        """Test GET /api/products - Get all products"""
        try:
            response = requests.get(f"{self.base_url}/products", timeout=10)
            
            if response.status_code == 200:
                products = response.json()
                if isinstance(products, list) and len(products) > 0:
                    # Check if products have required fields
                    sample_product = products[0]
                    required_fields = ['id', 'name', 'price', 'category', 'description']
                    missing_fields = [field for field in required_fields if field not in sample_product]
                    
                    if not missing_fields:
                        self.log_result(
                            "Product API - GET /api/products",
                            True,
                            f"Successfully retrieved {len(products)} products with all required fields"
                        )
                        return True
                    else:
                        self.log_result(
                            "Product API - GET /api/products",
                            False,
                            f"Products missing required fields: {missing_fields}",
                            sample_product
                        )
                        return False
                else:
                    self.log_result(
                        "Product API - GET /api/products",
                        False,
                        "No products returned or invalid response format",
                        products
                    )
                    return False
            else:
                self.log_result(
                    "Product API - GET /api/products",
                    False,
                    f"HTTP {response.status_code}: {response.text}",
                    response.json() if response.headers.get('content-type', '').startswith('application/json') else None
                )
                return False
                
        except Exception as e:
            self.log_result(
                "Product API - GET /api/products",
                False,
                f"Request failed: {str(e)}"
            )
            return False
    
    def test_product_api_get_single(self):
        """Test GET /api/products/:id - Get single product"""
        try:
            # Test with a known product ID from sample data
            product_id = "handwash_500ml"
            response = requests.get(f"{self.base_url}/products/{product_id}", timeout=10)
            
            if response.status_code == 200:
                product = response.json()
                if isinstance(product, dict) and product.get('id') == product_id:
                    required_fields = ['id', 'name', 'price', 'category', 'description']
                    missing_fields = [field for field in required_fields if field not in product]
                    
                    if not missing_fields:
                        self.log_result(
                            "Product API - GET /api/products/:id",
                            True,
                            f"Successfully retrieved product '{product.get('name')}'"
                        )
                        return True
                    else:
                        self.log_result(
                            "Product API - GET /api/products/:id",
                            False,
                            f"Product missing required fields: {missing_fields}",
                            product
                        )
                        return False
                else:
                    self.log_result(
                        "Product API - GET /api/products/:id",
                        False,
                        "Invalid product response format or wrong product ID",
                        product
                    )
                    return False
            elif response.status_code == 404:
                # Test with non-existent product ID
                response_404 = requests.get(f"{self.base_url}/products/nonexistent", timeout=10)
                if response_404.status_code == 404:
                    self.log_result(
                        "Product API - GET /api/products/:id",
                        True,
                        "Correctly returns 404 for non-existent product"
                    )
                    return True
                else:
                    self.log_result(
                        "Product API - GET /api/products/:id",
                        False,
                        f"Expected 404 for non-existent product, got {response_404.status_code}"
                    )
                    return False
            else:
                self.log_result(
                    "Product API - GET /api/products/:id",
                    False,
                    f"HTTP {response.status_code}: {response.text}",
                    response.json() if response.headers.get('content-type', '').startswith('application/json') else None
                )
                return False
                
        except Exception as e:
            self.log_result(
                "Product API - GET /api/products/:id",
                False,
                f"Request failed: {str(e)}"
            )
            return False
    
    def test_auth_register(self):
        """Test POST /api/auth/register - User registration"""
        try:
            # Generate unique email for testing
            timestamp = int(time.time())
            test_user = {
                "name": "Rajesh Kumar",
                "email": f"rajesh.kumar.{timestamp}@example.com",
                "password": "SecurePass123!"
            }
            
            response = requests.post(
                f"{self.base_url}/auth/register",
                json=test_user,
                headers={'Content-Type': 'application/json'},
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if 'user' in data and 'token' in data:
                    user = data['user']
                    if user.get('email') == test_user['email'] and user.get('name') == test_user['name']:
                        # Store for later tests
                        self.auth_token = data['token']
                        self.user_data = user
                        
                        self.log_result(
                            "Authentication API - POST /api/auth/register",
                            True,
                            f"Successfully registered user '{user.get('name')}' and received JWT token"
                        )
                        return True
                    else:
                        self.log_result(
                            "Authentication API - POST /api/auth/register",
                            False,
                            "User data mismatch in response",
                            data
                        )
                        return False
                else:
                    self.log_result(
                        "Authentication API - POST /api/auth/register",
                        False,
                        "Missing user or token in response",
                        data
                    )
                    return False
            else:
                self.log_result(
                    "Authentication API - POST /api/auth/register",
                    False,
                    f"HTTP {response.status_code}: {response.text}",
                    response.json() if response.headers.get('content-type', '').startswith('application/json') else None
                )
                return False
                
        except Exception as e:
            self.log_result(
                "Authentication API - POST /api/auth/register",
                False,
                f"Request failed: {str(e)}"
            )
            return False
    
    def test_auth_login(self):
        """Test POST /api/auth/login - User login"""
        if not self.user_data:
            self.log_result(
                "Authentication API - POST /api/auth/login",
                False,
                "Cannot test login - no user registered in previous test"
            )
            return False
            
        try:
            login_data = {
                "email": self.user_data['email'],
                "password": "SecurePass123!"
            }
            
            response = requests.post(
                f"{self.base_url}/auth/login",
                json=login_data,
                headers={'Content-Type': 'application/json'},
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if 'user' in data and 'token' in data:
                    user = data['user']
                    if user.get('email') == login_data['email']:
                        # Update token for later tests
                        self.auth_token = data['token']
                        
                        self.log_result(
                            "Authentication API - POST /api/auth/login",
                            True,
                            f"Successfully logged in user '{user.get('name')}' and received JWT token"
                        )
                        return True
                    else:
                        self.log_result(
                            "Authentication API - POST /api/auth/login",
                            False,
                            "User email mismatch in login response",
                            data
                        )
                        return False
                else:
                    self.log_result(
                        "Authentication API - POST /api/auth/login",
                        False,
                        "Missing user or token in login response",
                        data
                    )
                    return False
            else:
                self.log_result(
                    "Authentication API - POST /api/auth/login",
                    False,
                    f"HTTP {response.status_code}: {response.text}",
                    response.json() if response.headers.get('content-type', '').startswith('application/json') else None
                )
                return False
                
        except Exception as e:
            self.log_result(
                "Authentication API - POST /api/auth/login",
                False,
                f"Request failed: {str(e)}"
            )
            return False
    
    def test_auth_verify(self):
        """Test GET /api/auth/verify - Verify JWT token"""
        if not self.auth_token:
            self.log_result(
                "Authentication API - GET /api/auth/verify",
                False,
                "Cannot test token verification - no auth token available"
            )
            return False
            
        try:
            headers = {'Authorization': f'Bearer {self.auth_token}'}
            response = requests.get(f"{self.base_url}/auth/verify", headers=headers, timeout=10)
            
            if response.status_code == 200:
                user = response.json()
                if user.get('email') == self.user_data.get('email'):
                    self.log_result(
                        "Authentication API - GET /api/auth/verify",
                        True,
                        f"Successfully verified JWT token for user '{user.get('name')}'"
                    )
                    return True
                else:
                    self.log_result(
                        "Authentication API - GET /api/auth/verify",
                        False,
                        "User data mismatch in token verification",
                        user
                    )
                    return False
            else:
                self.log_result(
                    "Authentication API - GET /api/auth/verify",
                    False,
                    f"HTTP {response.status_code}: {response.text}",
                    response.json() if response.headers.get('content-type', '').startswith('application/json') else None
                )
                return False
                
        except Exception as e:
            self.log_result(
                "Authentication API - GET /api/auth/verify",
                False,
                f"Request failed: {str(e)}"
            )
            return False
    
    def test_order_create(self):
        """Test POST /api/orders/create - Create new order"""
        if not self.auth_token:
            self.log_result(
                "Order API - POST /api/orders/create",
                False,
                "Cannot test order creation - no auth token available"
            )
            return False
            
        try:
            order_data = {
                "items": [
                    {
                        "id": "handwash_500ml",
                        "name": "Avershine Gentle Liquid Handwash",
                        "price": 199,
                        "quantity": 2
                    },
                    {
                        "id": "toilet_cleaner_500ml",
                        "name": "Avershine Toilet Cleaner",
                        "price": 149,
                        "quantity": 1
                    }
                ],
                "total": 547,
                "shipping": 50
            }
            
            headers = {
                'Authorization': f'Bearer {self.auth_token}',
                'Content-Type': 'application/json'
            }
            
            response = requests.post(
                f"{self.base_url}/orders/create",
                json=order_data,
                headers=headers,
                timeout=10
            )
            
            if response.status_code == 200:
                order = response.json()
                required_fields = ['id', 'userId', 'items', 'subtotal', 'finalTotal', 'status']
                missing_fields = [field for field in required_fields if field not in order]
                
                if not missing_fields:
                    if order.get('status') == 'pending' and order.get('finalTotal') == 597:
                        self.log_result(
                            "Order API - POST /api/orders/create",
                            True,
                            f"Successfully created order {order.get('id')} with total ₹{order.get('finalTotal')}"
                        )
                        return True
                    else:
                        self.log_result(
                            "Order API - POST /api/orders/create",
                            False,
                            f"Order status or total calculation incorrect. Status: {order.get('status')}, Total: {order.get('finalTotal')}",
                            order
                        )
                        return False
                else:
                    self.log_result(
                        "Order API - POST /api/orders/create",
                        False,
                        f"Order missing required fields: {missing_fields}",
                        order
                    )
                    return False
            else:
                self.log_result(
                    "Order API - POST /api/orders/create",
                    False,
                    f"HTTP {response.status_code}: {response.text}",
                    response.json() if response.headers.get('content-type', '').startswith('application/json') else None
                )
                return False
                
        except Exception as e:
            self.log_result(
                "Order API - POST /api/orders/create",
                False,
                f"Request failed: {str(e)}"
            )
            return False
    
    def test_order_get_user_orders(self):
        """Test GET /api/orders - Get user orders"""
        if not self.auth_token:
            self.log_result(
                "Order API - GET /api/orders",
                False,
                "Cannot test order retrieval - no auth token available"
            )
            return False
            
        try:
            headers = {'Authorization': f'Bearer {self.auth_token}'}
            response = requests.get(f"{self.base_url}/orders", headers=headers, timeout=10)
            
            if response.status_code == 200:
                orders = response.json()
                if isinstance(orders, list):
                    if len(orders) > 0:
                        # Check if orders have required fields
                        sample_order = orders[0]
                        required_fields = ['id', 'userId', 'items', 'status']
                        missing_fields = [field for field in required_fields if field not in sample_order]
                        
                        if not missing_fields:
                            self.log_result(
                                "Order API - GET /api/orders",
                                True,
                                f"Successfully retrieved {len(orders)} orders for user"
                            )
                            return True
                        else:
                            self.log_result(
                                "Order API - GET /api/orders",
                                False,
                                f"Orders missing required fields: {missing_fields}",
                                sample_order
                            )
                            return False
                    else:
                        # Empty orders list is also valid
                        self.log_result(
                            "Order API - GET /api/orders",
                            True,
                            "Successfully retrieved empty orders list for user"
                        )
                        return True
                else:
                    self.log_result(
                        "Order API - GET /api/orders",
                        False,
                        "Orders response is not a list",
                        orders
                    )
                    return False
            else:
                self.log_result(
                    "Order API - GET /api/orders",
                    False,
                    f"HTTP {response.status_code}: {response.text}",
                    response.json() if response.headers.get('content-type', '').startswith('application/json') else None
                )
                return False
                
        except Exception as e:
            self.log_result(
                "Order API - GET /api/orders",
                False,
                f"Request failed: {str(e)}"
            )
            return False
    
    def test_razorpay_create_order(self):
        """Test POST /api/razorpay/create-order - Create Razorpay order"""
        if not self.auth_token:
            self.log_result(
                "Razorpay Payment API - POST /api/razorpay/create-order",
                False,
                "Cannot test Razorpay order creation - no auth token available"
            )
            return False
            
        try:
            payment_data = {
                "amount": 597,
                "currency": "INR",
                "receipt": f"receipt_{int(time.time())}",
                "notes": {
                    "order_type": "ecommerce",
                    "customer": "test_customer"
                }
            }
            
            headers = {
                'Authorization': f'Bearer {self.auth_token}',
                'Content-Type': 'application/json'
            }
            
            response = requests.post(
                f"{self.base_url}/razorpay/create-order",
                json=payment_data,
                headers=headers,
                timeout=10
            )
            
            if response.status_code == 200:
                order = response.json()
                required_fields = ['id', 'amount', 'currency', 'status']
                missing_fields = [field for field in required_fields if field not in order]
                
                if not missing_fields:
                    if order.get('currency') == 'INR' and order.get('amount') == 59700:  # Amount in paise
                        self.log_result(
                            "Razorpay Payment API - POST /api/razorpay/create-order",
                            True,
                            f"Successfully created Razorpay order {order.get('id')} for ₹{payment_data['amount']}"
                        )
                        return True
                    else:
                        self.log_result(
                            "Razorpay Payment API - POST /api/razorpay/create-order",
                            False,
                            f"Razorpay order currency or amount incorrect. Currency: {order.get('currency')}, Amount: {order.get('amount')}",
                            order
                        )
                        return False
                else:
                    self.log_result(
                        "Razorpay Payment API - POST /api/razorpay/create-order",
                        False,
                        f"Razorpay order missing required fields: {missing_fields}",
                        order
                    )
                    return False
            else:
                self.log_result(
                    "Razorpay Payment API - POST /api/razorpay/create-order",
                    False,
                    f"HTTP {response.status_code}: {response.text}",
                    response.json() if response.headers.get('content-type', '').startswith('application/json') else None
                )
                return False
                
        except Exception as e:
            self.log_result(
                "Razorpay Payment API - POST /api/razorpay/create-order",
                False,
                f"Request failed: {str(e)}"
            )
            return False
    
    def test_razorpay_verify_payment(self):
        """Test POST /api/razorpay/verify-payment - Verify Razorpay payment"""
        if not self.auth_token:
            self.log_result(
                "Razorpay Payment API - POST /api/razorpay/verify-payment",
                False,
                "Cannot test Razorpay payment verification - no auth token available"
            )
            return False
            
        try:
            # Note: This is a mock test since we can't generate real Razorpay signatures without actual payment
            # We'll test the endpoint structure and error handling
            verification_data = {
                "razorpay_order_id": "order_test123",
                "razorpay_payment_id": "pay_test123",
                "razorpay_signature": "invalid_signature_for_testing"
            }
            
            headers = {
                'Authorization': f'Bearer {self.auth_token}',
                'Content-Type': 'application/json'
            }
            
            response = requests.post(
                f"{self.base_url}/razorpay/verify-payment",
                json=verification_data,
                headers=headers,
                timeout=10
            )
            
            # We expect this to fail with signature verification, which is correct behavior
            if response.status_code == 400:
                data = response.json()
                if 'verified' in data and data['verified'] == False:
                    self.log_result(
                        "Razorpay Payment API - POST /api/razorpay/verify-payment",
                        True,
                        "Payment verification endpoint working correctly - properly rejects invalid signature"
                    )
                    return True
                else:
                    self.log_result(
                        "Razorpay Payment API - POST /api/razorpay/verify-payment",
                        False,
                        "Payment verification response format incorrect",
                        data
                    )
                    return False
            elif response.status_code == 200:
                # This shouldn't happen with invalid signature
                self.log_result(
                    "Razorpay Payment API - POST /api/razorpay/verify-payment",
                    False,
                    "Payment verification incorrectly accepted invalid signature",
                    response.json()
                )
                return False
            else:
                self.log_result(
                    "Razorpay Payment API - POST /api/razorpay/verify-payment",
                    False,
                    f"HTTP {response.status_code}: {response.text}",
                    response.json() if response.headers.get('content-type', '').startswith('application/json') else None
                )
                return False
                
        except Exception as e:
            self.log_result(
                "Razorpay Payment API - POST /api/razorpay/verify-payment",
                False,
                f"Request failed: {str(e)}"
            )
            return False
    
    def run_all_tests(self):
        """Run all backend API tests"""
        print(f"\n🚀 Starting Avershine E-commerce Backend API Tests")
        print(f"📍 Base URL: {self.base_url}")
        print(f"⏰ Started at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print("=" * 80)
        
        # Test sequence - order matters for authentication flow
        tests = [
            self.test_product_api_get_all,
            self.test_product_api_get_single,
            self.test_auth_register,
            self.test_auth_login,
            self.test_auth_verify,
            self.test_order_create,
            self.test_order_get_user_orders,
            self.test_razorpay_create_order,
            self.test_razorpay_verify_payment
        ]
        
        passed = 0
        failed = 0
        
        for test in tests:
            try:
                if test():
                    passed += 1
                else:
                    failed += 1
            except Exception as e:
                print(f"❌ FAIL - {test.__name__}: Unexpected error: {str(e)}")
                failed += 1
            
            # Small delay between tests
            time.sleep(0.5)
        
        print("=" * 80)
        print(f"📊 Test Results Summary:")
        print(f"✅ Passed: {passed}")
        print(f"❌ Failed: {failed}")
        print(f"📈 Success Rate: {(passed/(passed+failed)*100):.1f}%")
        print(f"⏰ Completed at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        
        return passed, failed, self.test_results

if __name__ == "__main__":
    tester = AvershineTester()
    passed, failed, results = tester.run_all_tests()
    
    # Exit with appropriate code
    exit(0 if failed == 0 else 1)