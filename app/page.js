'use client'

import { useState, useEffect } from 'react'
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { 
  ShoppingCart, 
  User, 
  Search, 
  Star, 
  Shield, 
  Leaf, 
  Heart,
  Menu,
  Plus,
  Minus,
  Trash2,
  Phone,
  Mail,
  MapPin,
  Truck,
  CheckCircle,
  AlertCircle
} from 'lucide-react'
import { toast } from 'sonner'

export default function App() {
  // State management
  const [currentPage, setCurrentPage] = useState('home')
  const [products, setProducts] = useState([])
  const [filteredProducts, setFilteredProducts] = useState([])
  const [cart, setCart] = useState([])
  const [user, setUser] = useState(null)
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [isLoading, setIsLoading] = useState(false)

  // Load data on mount
  useEffect(() => {
    loadProducts()
    loadCartFromStorage()
    checkAuthStatus()
  }, [])

  // Filter products based on search and category
  useEffect(() => {
    let filtered = products
    
    if (searchQuery) {
      filtered = filtered.filter(product => 
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.description.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }
    
    if (categoryFilter !== 'all') {
      filtered = filtered.filter(product => product.category === categoryFilter)
    }
    
    setFilteredProducts(filtered)
  }, [products, searchQuery, categoryFilter])

  // API Functions
  const loadProducts = async () => {
    try {
      setIsLoading(true)
      const response = await fetch('/api/products')
      if (response.ok) {
        const data = await response.json()
        setProducts(data)
      }
    } catch (error) {
      console.error('Error loading products:', error)
      toast.error('Failed to load products')
    } finally {
      setIsLoading(false)
    }
  }

  const checkAuthStatus = async () => {
    try {
      const token = localStorage.getItem('auth_token')
      if (token) {
        const response = await fetch('/api/auth/verify', {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (response.ok) {
          const userData = await response.json()
          setUser(userData)
        }
      }
    } catch (error) {
      console.error('Auth check failed:', error)
    }
  }

  const login = async (email, password) => {
    try {
      setIsLoading(true)
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
      
      const data = await response.json()
      
      if (response.ok) {
        localStorage.setItem('auth_token', data.token)
        setUser(data.user)
        toast.success('Login successful!')
        return true
      } else {
        toast.error(data.error || 'Login failed')
        return false
      }
    } catch (error) {
      console.error('Login error:', error)
      toast.error('Login failed')
      return false
    } finally {
      setIsLoading(false)
    }
  }

  const register = async (name, email, password) => {
    try {
      setIsLoading(true)
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password })
      })
      
      const data = await response.json()
      
      if (response.ok) {
        localStorage.setItem('auth_token', data.token)
        setUser(data.user)
        toast.success('Registration successful!')
        return true
      } else {
        toast.error(data.error || 'Registration failed')
        return false
      }
    } catch (error) {
      console.error('Registration error:', error)
      toast.error('Registration failed')
      return false
    } finally {
      setIsLoading(false)
    }
  }

  const logout = () => {
    localStorage.removeItem('auth_token')
    setUser(null)
    setCart([])
    toast.success('Logged out successfully')
  }

  // Cart Functions
  const loadCartFromStorage = () => {
    try {
      const savedCart = localStorage.getItem('avershine_cart')
      if (savedCart) {
        setCart(JSON.parse(savedCart))
      }
    } catch (error) {
      console.error('Error loading cart:', error)
    }
  }

  const saveCartToStorage = (cartData) => {
    localStorage.setItem('avershine_cart', JSON.stringify(cartData))
  }

  const addToCart = (product, size = '500ml', quantity = 1) => {
    const cartItem = {
      id: `${product.id}_${size}`,
      productId: product.id,
      name: product.name,
      price: product.price,
      size,
      quantity,
      image: product.image
    }
    
    const newCart = [...cart]
    const existingItemIndex = newCart.findIndex(item => item.id === cartItem.id)
    
    if (existingItemIndex >= 0) {
      newCart[existingItemIndex].quantity += quantity
    } else {
      newCart.push(cartItem)
    }
    
    setCart(newCart)
    saveCartToStorage(newCart)
    toast.success(`${product.name} added to cart!`)
  }

  const updateCartQuantity = (itemId, newQuantity) => {
    if (newQuantity <= 0) {
      removeFromCart(itemId)
      return
    }
    
    const newCart = cart.map(item => 
      item.id === itemId ? { ...item, quantity: newQuantity } : item
    )
    setCart(newCart)
    saveCartToStorage(newCart)
  }

  const removeFromCart = (itemId) => {
    const newCart = cart.filter(item => item.id !== itemId)
    setCart(newCart)
    saveCartToStorage(newCart)
    toast.success('Item removed from cart')
  }

  const getCartTotal = () => {
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0)
  }

  const getCartItemCount = () => {
    return cart.reduce((total, item) => total + item.quantity, 0)
  }

  // Checkout function
  const handleCheckout = async () => {
    if (!user) {
      toast.error('Please login to proceed with checkout')
      return
    }

    if (cart.length === 0) {
      toast.error('Your cart is empty')
      return
    }

    try {
      setIsLoading(true)
      
      // Create order
      const orderData = {
        items: cart,
        total: getCartTotal(),
        shipping: getCartTotal() >= 499 ? 0 : 50
      }

      const response = await fetch('/api/orders/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify(orderData)
      })

      const order = await response.json()
      
      if (!response.ok) {
        throw new Error(order.error || 'Failed to create order')
      }

      // Create Razorpay order
      const razorpayResponse = await fetch('/api/razorpay/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify({
          amount: order.finalTotal,
          receipt: order.id,
          notes: { orderId: order.id }
        })
      })

      const razorpayOrder = await razorpayResponse.json()
      
      if (!razorpayResponse.ok) {
        throw new Error(razorpayOrder.error || 'Failed to create payment order')
      }

      // Initialize Razorpay checkout
      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        name: 'Avershine',
        description: 'Home & Hygiene Products',
        order_id: razorpayOrder.id,
        prefill: {
          name: user.name,
          email: user.email,
          contact: user.phone || ''
        },
        theme: {
          color: '#00A99D'
        },
        handler: async function (response) {
          try {
            // Verify payment
            const verifyResponse = await fetch('/api/razorpay/verify-payment', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${localStorage.getItem('auth_token')}`
              },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                orderId: order.id
              })
            })

            const verifyData = await verifyResponse.json()

            if (verifyData.verified) {
              setCart([])
              saveCartToStorage([])
              toast.success('Payment successful! Order confirmed.')
              setCurrentPage('orders')
            } else {
              toast.error('Payment verification failed')
            }
          } catch (err) {
            console.error('Payment verification error:', err)
            toast.error('Payment verification failed')
          }
        },
        modal: {
          ondismiss: function () {
            setIsLoading(false)
          }
        }
      }

      const paymentObject = new window.Razorpay(options)
      paymentObject.open()
      
    } catch (error) {
      console.error('Checkout error:', error)
      toast.error(error.message || 'Checkout failed')
    } finally {
      setIsLoading(false)
    }
  }

  // Sample product data (will be replaced by API)
  const sampleProducts = [
    {
      id: 'handwash_500ml',
      name: 'Avershine Gentle Liquid Handwash',
      price: 199,
      category: 'handwash',
      image: 'https://images.unsplash.com/photo-1712842817653-f2dda12471b0',
      description: 'Deeply cleanses while protecting skin\'s natural moisture. Mild, fast-foaming formula with fresh citrus scent.',
      sizes: ['200ml', '500ml', '1L'],
      rating: 4.5,
      inStock: true
    },
    {
      id: 'toilet_cleaner_500ml',
      name: 'Avershine Toilet Cleaner',
      price: 149,
      category: 'toilet-cleaner',
      image: 'https://images.unsplash.com/photo-1584969692915-882ae5013447',
      description: 'Powerful limescale & stain remover with fresh fragrance, safe on ceramic surfaces.',
      sizes: ['500ml', '1L', '2L'],
      rating: 4.7,
      inStock: true
    },
    {
      id: 'surface_cleaner_500ml',
      name: 'Avershine Multi-Surface Cleaner',
      price: 179,
      category: 'surface-cleaner',
      image: 'https://images.unsplash.com/photo-1607690665602-19b9fa25c217',
      description: 'All-purpose cleaner for kitchen, bathroom, and home surfaces. Antibacterial formula.',
      sizes: ['500ml', '1L'],
      rating: 4.4,
      inStock: true
    },
    {
      id: 'disinfectant_spray_250ml',
      name: 'Avershine Disinfectant Spray',
      price: 129,
      category: 'disinfectant',
      image: 'https://images.unsplash.com/photo-1550630997-c46a95b7c1b3',
      description: '99.9% germ protection for surfaces, fabrics, and air. Quick-drying formula.',
      sizes: ['250ml', '500ml'],
      rating: 4.6,
      inStock: true
    }
  ]

  // Use sample products if API data not loaded
  const displayProducts = products.length > 0 ? filteredProducts : sampleProducts

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        {/* Top Banner */}
        <div className="bg-primary text-primary-foreground py-2 text-center text-sm">
          Free shipping over ₹499 — Delivered fast across India
        </div>
        
        <div className="container flex h-14 items-center">
          {/* Logo */}
          <div className="flex items-center space-x-2">
            <h1 
              className="text-2xl font-bold text-primary cursor-pointer"
              onClick={() => setCurrentPage('home')}
            >
              Avershine
            </h1>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-6 ml-8">
            <button 
              onClick={() => setCurrentPage('home')}
              className={`text-sm font-medium transition-colors hover:text-primary ${currentPage === 'home' ? 'text-primary' : 'text-muted-foreground'}`}
            >
              Home
            </button>
            <button 
              onClick={() => setCurrentPage('shop')}
              className={`text-sm font-medium transition-colors hover:text-primary ${currentPage === 'shop' ? 'text-primary' : 'text-muted-foreground'}`}
            >
              Shop
            </button>
            <button 
              onClick={() => setCurrentPage('about')}
              className={`text-sm font-medium transition-colors hover:text-primary ${currentPage === 'about' ? 'text-primary' : 'text-muted-foreground'}`}
            >
              About
            </button>
            <button 
              onClick={() => setCurrentPage('contact')}
              className={`text-sm font-medium transition-colors hover:text-primary ${currentPage === 'contact' ? 'text-primary' : 'text-muted-foreground'}`}
            >
              Contact
            </button>
          </nav>

          <div className="ml-auto flex items-center space-x-4">
            {/* Search */}
            <div className="hidden md:flex items-center space-x-2">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-64"
              />
            </div>

            {/* User Menu */}
            {user ? (
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="ghost" size="sm">
                    <User className="h-4 w-4" />
                    <span className="ml-2">{user.name}</span>
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Account</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <Button 
                      onClick={() => setCurrentPage('orders')}
                      variant="outline" 
                      className="w-full"
                    >
                      My Orders
                    </Button>
                    <Button onClick={logout} variant="destructive" className="w-full">
                      Logout
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            ) : (
              <AuthDialog onLogin={login} onRegister={register} isLoading={isLoading} />
            )}

            {/* Cart */}
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="sm" className="relative">
                  <ShoppingCart className="h-4 w-4" />
                  {getCartItemCount() > 0 && (
                    <Badge className="absolute -top-2 -right-2 h-5 w-5 rounded-full p-0 text-xs">
                      {getCartItemCount()}
                    </Badge>
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent>
                <SheetHeader>
                  <SheetTitle>Shopping Cart</SheetTitle>
                  <SheetDescription>
                    {cart.length} items in your cart
                  </SheetDescription>
                </SheetHeader>
                <div className="mt-6 space-y-4">
                  {cart.length === 0 ? (
                    <p className="text-muted-foreground">Your cart is empty</p>
                  ) : (
                    <>
                      {cart.map((item) => (
                        <div key={item.id} className="flex items-center space-x-4">
                          <img 
                            src={item.image} 
                            alt={item.name}
                            className="h-12 w-12 rounded object-cover"
                          />
                          <div className="flex-1">
                            <h4 className="text-sm font-medium">{item.name}</h4>
                            <p className="text-sm text-muted-foreground">{item.size}</p>
                            <p className="text-sm font-medium">₹{item.price}</p>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                            >
                              <Minus className="h-3 w-3" />
                            </Button>
                            <span className="text-sm">{item.quantity}</span>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                            >
                              <Plus className="h-3 w-3" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => removeFromCart(item.id)}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      ))}
                      <Separator />
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span>Subtotal:</span>
                          <span>₹{getCartTotal()}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span>Shipping:</span>
                          <span>{getCartTotal() >= 499 ? 'Free' : '₹50'}</span>
                        </div>
                        <div className="flex justify-between font-medium">
                          <span>Total:</span>
                          <span>₹{getCartTotal() + (getCartTotal() >= 499 ? 0 : 50)}</span>
                        </div>
                      </div>
                      <Button 
                        onClick={handleCheckout} 
                        className="w-full"
                        disabled={isLoading}
                      >
                        {isLoading ? 'Processing...' : 'Checkout'}
                      </Button>
                    </>
                  )}
                </div>
              </SheetContent>
            </Sheet>

            {/* Mobile Menu */}
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="sm" className="md:hidden">
                  <Menu className="h-4 w-4" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left">
                <SheetHeader>
                  <SheetTitle>Menu</SheetTitle>
                </SheetHeader>
                <nav className="mt-6 space-y-4">
                  <button 
                    onClick={() => setCurrentPage('home')}
                    className="block text-left w-full py-2 text-sm font-medium"
                  >
                    Home
                  </button>
                  <button 
                    onClick={() => setCurrentPage('shop')}
                    className="block text-left w-full py-2 text-sm font-medium"
                  >
                    Shop
                  </button>
                  <button 
                    onClick={() => setCurrentPage('about')}
                    className="block text-left w-full py-2 text-sm font-medium"
                  >
                    About
                  </button>
                  <button 
                    onClick={() => setCurrentPage('contact')}
                    className="block text-left w-full py-2 text-sm font-medium"
                  >
                    Contact
                  </button>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main>
        {currentPage === 'home' && <HomePage products={displayProducts} addToCart={addToCart} setCurrentPage={setCurrentPage} />}
        {currentPage === 'shop' && <ShopPage products={displayProducts} addToCart={addToCart} setSelectedProduct={setSelectedProduct} categoryFilter={categoryFilter} setCategoryFilter={setCategoryFilter} />}
        {currentPage === 'about' && <AboutPage />}
        {currentPage === 'contact' && <ContactPage />}
        {currentPage === 'orders' && <OrdersPage user={user} />}
      </main>

      {/* Product Detail Modal */}
      {selectedProduct && (
        <ProductDetailModal 
          product={selectedProduct} 
          onClose={() => setSelectedProduct(null)}
          addToCart={addToCart}
        />
      )}

      {/* Footer */}
      <footer className="bg-muted/50 mt-20">
        <div className="container py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <h3 className="text-lg font-semibold mb-4">Avershine</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Effective, safe, and affordable cleaning products for Indian homes.
              </p>
              <div className="flex space-x-2">
                <Badge variant="secondary">Made in India</Badge>
                <Badge variant="secondary">Dermatologically tested</Badge>
              </div>
            </div>
            <div>
              <h4 className="font-medium mb-4">Products</h4>
              <ul className="space-y-2 text-sm">
                <li><button onClick={() => {setCurrentPage('shop'); setCategoryFilter('handwash')}}>Handwash</button></li>
                <li><button onClick={() => {setCurrentPage('shop'); setCategoryFilter('toilet-cleaner')}}>Toilet Cleaner</button></li>
                <li><button onClick={() => {setCurrentPage('shop'); setCategoryFilter('surface-cleaner')}}>Surface Cleaner</button></li>
                <li><button onClick={() => {setCurrentPage('shop'); setCategoryFilter('disinfectant')}}>Disinfectant</button></li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium mb-4">Support</h4>
              <ul className="space-y-2 text-sm">
                <li><button onClick={() => setCurrentPage('contact')}>Contact Us</button></li>
                <li><a href="#" className="hover:underline">Shipping Info</a></li>
                <li><a href="#" className="hover:underline">Returns</a></li>
                <li><a href="#" className="hover:underline">FAQ</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium mb-4">Newsletter</h4>
              <p className="text-sm text-muted-foreground mb-4">
                Get 10% off your first order
              </p>
              <div className="flex space-x-2">
                <Input placeholder="Enter email" className="flex-1" />
                <Button size="sm">Subscribe</Button>
              </div>
            </div>
          </div>
          <Separator className="my-8" />
          <div className="flex flex-col md:flex-row justify-between items-center text-sm text-muted-foreground">
            <p>&copy; 2024 Avershine. All rights reserved.</p>
            <div className="mt-4 md:mt-0">
              <span>We accept: </span>
              <Badge variant="outline" className="ml-2">UPI</Badge>
              <Badge variant="outline" className="ml-1">Cards</Badge>
              <Badge variant="outline" className="ml-1">Net Banking</Badge>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

// Homepage Component
function HomePage({ products, addToCart, setCurrentPage }) {
  return (
    <>
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-primary/10 to-secondary py-20">
        <div className="container">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h1 className="text-4xl lg:text-6xl font-bold mb-6">
                Avershine — Everyday Clean, Confident Home
              </h1>
              <p className="text-xl text-muted-foreground mb-8">
                Powerful cleaning, gentle on hands. Made for Indian homes.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 mb-8">
                <Button size="lg" onClick={() => setCurrentPage('shop')}>
                  Shop Bestsellers
                </Button>
                <Button size="lg" variant="outline" onClick={() => setCurrentPage('about')}>
                  Learn More
                </Button>
              </div>
              <div className="flex items-center space-x-6 text-sm">
                <div className="flex items-center space-x-2">
                  <Shield className="h-4 w-4 text-primary" />
                  <span>Dermatologically Tested</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Heart className="h-4 w-4 text-primary" />
                  <span>Kid & Pet Safe</span>
                </div>
                <div className="flex items-center space-x-2">
                  <CheckCircle className="h-4 w-4 text-primary" />
                  <span>Made in India</span>
                </div>
              </div>
            </div>
            <div className="relative">
              <img
                src="https://images.unsplash.com/photo-1607690665602-19b9fa25c217"
                alt="Avershine Products"
                className="rounded-lg shadow-2xl"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-16">
        <div className="container">
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Shield className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Effective Cleaning</h3>
              <p className="text-muted-foreground">
                Powerful formulations that remove tough stains and germs
              </p>
            </div>
            <div className="text-center">
              <div className="bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Heart className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Skin-Safe Formula</h3>
              <p className="text-muted-foreground">
                Gentle on hands while being tough on dirt and bacteria
              </p>
            </div>
            <div className="text-center">
              <div className="bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Leaf className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Eco-Friendly</h3>
              <p className="text-muted-foreground">
                Biodegradable ingredients in sustainable packaging
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Bestsellers Section */}
      <section className="py-16 bg-muted/30">
        <div className="container">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Our Bestsellers</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Discover our most popular cleaning products trusted by thousands of Indian households
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} addToCart={addToCart} />
            ))}
          </div>
          <div className="text-center mt-8">
            <Button onClick={() => setCurrentPage('shop')}>View All Products</Button>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-16">
        <div className="container">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">How to Use</h2>
            <p className="text-muted-foreground">Simple 3-step process for perfect results</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="bg-primary text-primary-foreground w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">
                1
              </div>
              <h3 className="text-xl font-semibold mb-2">Apply</h3>
              <p className="text-muted-foreground">
                Apply product directly to the surface or hands
              </p>
            </div>
            <div className="text-center">
              <div className="bg-primary text-primary-foreground w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">
                2
              </div>
              <h3 className="text-xl font-semibold mb-2">Wait</h3>
              <p className="text-muted-foreground">
                Let the formula work for 30 seconds to break down dirt
              </p>
            </div>
            <div className="text-center">
              <div className="bg-primary text-primary-foreground w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">
                3
              </div>
              <h3 className="text-xl font-semibold mb-2">Rinse</h3>
              <p className="text-muted-foreground">
                Rinse with water for sparkling clean results
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-16 bg-muted/30">
        <div className="container">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Shop by Category</h2>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => setCurrentPage('shop')}>
              <CardContent className="p-6 text-center">
                <img 
                  src="https://images.unsplash.com/photo-1712842817653-f2dda12471b0" 
                  alt="Handwash" 
                  className="w-full h-32 object-cover rounded mb-4"
                />
                <h3 className="font-semibold">Liquid Handwash</h3>
                <p className="text-sm text-muted-foreground">Gentle & effective</p>
              </CardContent>
            </Card>
            <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => setCurrentPage('shop')}>
              <CardContent className="p-6 text-center">
                <img 
                  src="https://images.unsplash.com/photo-1584969692915-882ae5013447" 
                  alt="Toilet Cleaner" 
                  className="w-full h-32 object-cover rounded mb-4"
                />
                <h3 className="font-semibold">Toilet Cleaner</h3>
                <p className="text-sm text-muted-foreground">Powerful & safe</p>
              </CardContent>
            </Card>
            <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => setCurrentPage('shop')}>
              <CardContent className="p-6 text-center">
                <img 
                  src="https://images.unsplash.com/photo-1607690665602-19b9fa25c217" 
                  alt="Surface Cleaner" 
                  className="w-full h-32 object-cover rounded mb-4"
                />
                <h3 className="font-semibold">Surface Cleaner</h3>
                <p className="text-sm text-muted-foreground">Multi-purpose</p>
              </CardContent>
            </Card>
            <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => setCurrentPage('shop')}>
              <CardContent className="p-6 text-center">
                <img 
                  src="https://images.unsplash.com/photo-1550630997-c46a95b7c1b3" 
                  alt="Disinfectant" 
                  className="w-full h-32 object-cover rounded mb-4"
                />
                <h3 className="font-semibold">Disinfectant Spray</h3>
                <p className="text-sm text-muted-foreground">99.9% germ protection</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Testimonial Section */}
      <section className="py-16">
        <div className="container">
          <Card className="max-w-4xl mx-auto">
            <CardContent className="p-12 text-center">
              <div className="flex justify-center mb-4">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                ))}
              </div>
              <blockquote className="text-xl font-medium mb-4">
                "Avershine products have transformed our home cleaning routine. The handwash is so gentle on my family's skin, and the toilet cleaner works amazingly well. Highly recommended!"
              </blockquote>
              <cite className="text-muted-foreground">
                — Priya Sharma, Mumbai
              </cite>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Subscription CTA */}
      <section className="py-16 bg-primary text-primary-foreground">
        <div className="container text-center">
          <h2 className="text-3xl font-bold mb-4">Never Run Out Again</h2>
          <p className="text-xl mb-8 opacity-90">
            Subscribe & Save 15% on regular delivery
          </p>
          <Button size="lg" variant="secondary">
            Start Subscription
          </Button>
        </div>
      </section>
    </>
  )
}

// Shop Page Component
function ShopPage({ products, addToCart, setSelectedProduct, categoryFilter, setCategoryFilter }) {
  return (
    <div className="container py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-4">Shop All Products</h1>
        <div className="flex flex-col sm:flex-row gap-4">
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Filter by category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Products</SelectItem>
              <SelectItem value="handwash">Handwash</SelectItem>
              <SelectItem value="toilet-cleaner">Toilet Cleaner</SelectItem>
              <SelectItem value="surface-cleaner">Surface Cleaner</SelectItem>
              <SelectItem value="disinfectant">Disinfectant</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {products.map((product) => (
          <ProductCard 
            key={product.id} 
            product={product} 
            addToCart={addToCart}
            onQuickView={() => setSelectedProduct(product)}
          />
        ))}
      </div>

      {products.length === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">No products found matching your criteria.</p>
        </div>
      )}
    </div>
  )
}

// Product Card Component
function ProductCard({ product, addToCart, onQuickView }) {
  const [selectedSize, setSelectedSize] = useState(product.sizes?.[0] || '500ml')

  return (
    <Card className="group hover:shadow-lg transition-shadow">
      <CardContent className="p-4">
        <div className="aspect-square mb-4 overflow-hidden rounded-lg bg-muted">
          <img
            src={product.image}
            alt={product.name}
            className="h-full w-full object-cover group-hover:scale-105 transition-transform"
          />
        </div>
        <div className="space-y-2">
          <h3 className="font-semibold line-clamp-2">{product.name}</h3>
          <div className="flex items-center space-x-1">
            {[...Array(5)].map((_, i) => (
              <Star 
                key={i} 
                className={`h-3 w-3 ${i < Math.floor(product.rating || 4.5) ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground'}`} 
              />
            ))}
            <span className="text-xs text-muted-foreground ml-1">
              ({product.rating || 4.5})
            </span>
          </div>
          <p className="text-sm text-muted-foreground line-clamp-2">
            {product.description}
          </p>
          <div className="flex items-center justify-between">
            <span className="text-lg font-bold">₹{product.price}</span>
            {product.inStock ? (
              <Badge variant="secondary" className="text-xs">In Stock</Badge>
            ) : (
              <Badge variant="destructive" className="text-xs">Out of Stock</Badge>
            )}
          </div>
          {product.sizes && (
            <Select value={selectedSize} onValueChange={setSelectedSize}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {product.sizes.map((size) => (
                  <SelectItem key={size} value={size}>{size}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <div className="flex space-x-2 pt-2">
            <Button 
              size="sm" 
              className="flex-1"
              onClick={() => addToCart(product, selectedSize)}
              disabled={!product.inStock}
            >
              Add to Cart
            </Button>
            {onQuickView && (
              <Button size="sm" variant="outline" onClick={onQuickView}>
                Quick View
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// Product Detail Modal Component
function ProductDetailModal({ product, onClose, addToCart }) {
  const [selectedSize, setSelectedSize] = useState(product.sizes?.[0] || '500ml')
  const [quantity, setQuantity] = useState(1)

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>{product.name}</DialogTitle>
          <DialogDescription>Product details and specifications</DialogDescription>
        </DialogHeader>
        <div className="grid md:grid-cols-2 gap-8">
          <div>
            <img
              src={product.image}
              alt={product.name}
              className="w-full aspect-square object-cover rounded-lg"
            />
          </div>
          <div className="space-y-6">
            <div>
              <div className="flex items-center space-x-2 mb-2">
                {[...Array(5)].map((_, i) => (
                  <Star 
                    key={i} 
                    className={`h-4 w-4 ${i < Math.floor(product.rating || 4.5) ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground'}`} 
                  />
                ))}
                <span className="text-sm text-muted-foreground">
                  ({product.rating || 4.5})
                </span>
              </div>
              <p className="text-2xl font-bold">₹{product.price}</p>
            </div>

            <p className="text-muted-foreground">
              {product.description}
            </p>

            <Tabs defaultValue="description">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="description">Description</TabsTrigger>
                <TabsTrigger value="ingredients">Ingredients</TabsTrigger>
                <TabsTrigger value="usage">How to Use</TabsTrigger>
              </TabsList>
              <TabsContent value="description" className="mt-4">
                <p className="text-sm text-muted-foreground">
                  This premium {product.category} is formulated with advanced cleaning agents that provide effective results while being gentle on surfaces and skin. Perfect for daily use in Indian households.
                </p>
              </TabsContent>
              <TabsContent value="ingredients" className="mt-4">
                <p className="text-sm text-muted-foreground">
                  Aqua, Sodium Laureth Sulfate, Cocamidopropyl Betaine, Sodium Chloride, Glycerin, Citric Acid, Preservative, Fragrance. Free from harmful phosphates and parabens.
                </p>
              </TabsContent>
              <TabsContent value="usage" className="mt-4">
                <div className="text-sm text-muted-foreground space-y-2">
                  <p>1. Apply product directly to the surface or hands</p>
                  <p>2. Allow 30 seconds for the formula to work</p>
                  <p>3. Rinse thoroughly with water</p>
                  <p>4. For best results, use regularly</p>
                </div>
              </TabsContent>
            </Tabs>

            <div className="space-y-4">
              {product.sizes && (
                <div>
                  <Label className="text-sm font-medium">Size</Label>
                  <Select value={selectedSize} onValueChange={setSelectedSize}>
                    <SelectTrigger className="w-full mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {product.sizes.map((size) => (
                        <SelectItem key={size} value={size}>{size}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div>
                <Label className="text-sm font-medium">Quantity</Label>
                <div className="flex items-center space-x-2 mt-1">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  >
                    <Minus className="h-3 w-3" />
                  </Button>
                  <span className="text-sm font-medium w-8 text-center">{quantity}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setQuantity(quantity + 1)}
                  >
                    <Plus className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex space-x-4">
              <Button 
                className="flex-1"
                onClick={() => {
                  addToCart(product, selectedSize, quantity)
                  onClose()
                }}
                disabled={!product.inStock}
              >
                Add to Cart
              </Button>
              <Button variant="outline">
                Subscribe & Save 15%
              </Button>
            </div>

            <div className="bg-muted/50 p-4 rounded-lg">
              <div className="flex items-center space-x-2 text-sm">
                <Shield className="h-4 w-4 text-primary" />
                <span>Dermatologically tested</span>
              </div>
              <div className="flex items-center space-x-2 text-sm mt-1">
                <CheckCircle className="h-4 w-4 text-primary" />
                <span>No harmful phosphates</span>
              </div>
              <div className="flex items-center space-x-2 text-sm mt-1">
                <Heart className="h-4 w-4 text-primary" />
                <span>Kid & Pet safe</span>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// Auth Dialog Component
function AuthDialog({ onLogin, onRegister, isLoading }) {
  const [isLogin, setIsLogin] = useState(true)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: ''
  })

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (isLogin) {
      const success = await onLogin(formData.email, formData.password)
      if (success) {
        setFormData({ name: '', email: '', password: '' })
      }
    } else {
      const success = await onRegister(formData.name, formData.email, formData.password)
      if (success) {
        setFormData({ name: '', email: '', password: '' })
      }
    }
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          <User className="h-4 w-4" />
          <span className="ml-2">Login</span>
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isLogin ? 'Login' : 'Create Account'}</DialogTitle>
          <DialogDescription>
            {isLogin ? 'Sign in to your account' : 'Join Avershine today'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <div>
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>
          )}
          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
            />
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required
            />
          </div>
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? 'Processing...' : (isLogin ? 'Login' : 'Create Account')}
          </Button>
        </form>
        <div className="text-center">
          <Button 
            variant="link" 
            onClick={() => setIsLogin(!isLogin)}
            className="text-sm"
          >
            {isLogin ? 'Need an account? Sign up' : 'Already have an account? Sign in'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// About Page Component
function AboutPage() {
  return (
    <div className="container py-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-6">About Avershine</h1>
          <p className="text-xl text-muted-foreground">
            Bringing you effective, safe, and affordable cleaning solutions for Indian homes
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-12 items-center mb-16">
          <div>
            <img 
              src="https://images.pexels.com/photos/33986942/pexels-photo-33986942.jpeg" 
              alt="Family using Avershine products"
              className="rounded-lg shadow-lg"
            />
          </div>
          <div>
            <h2 className="text-3xl font-bold mb-6">Our Story</h2>
            <p className="text-muted-foreground mb-4">
              Founded with a mission to provide Indian families with cleaning products that are both effective and safe, Avershine has been trusted by thousands of households across the country.
            </p>
            <p className="text-muted-foreground mb-4">
              We understand the unique needs of Indian homes - from dealing with hard water stains to ensuring products are gentle enough for daily use by the entire family.
            </p>
            <p className="text-muted-foreground">
              Every Avershine product is dermatologically tested, made with biodegradable ingredients, and formulated specifically for Indian conditions.
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-8 mb-16">
          <Card>
            <CardContent className="p-6 text-center">
              <Shield className="h-12 w-12 text-primary mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">Safe & Tested</h3>
              <p className="text-muted-foreground">
                All products are dermatologically tested and safe for daily use
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 text-center">
              <Leaf className="h-12 w-12 text-primary mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">Eco-Friendly</h3>
              <p className="text-muted-foreground">
                Made with biodegradable ingredients in sustainable packaging
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 text-center">
              <CheckCircle className="h-12 w-12 text-primary mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">Made in India</h3>
              <p className="text-muted-foreground">
                Proudly manufactured in India with local quality standards
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="bg-muted/30 p-8 rounded-lg">
          <h2 className="text-2xl font-bold mb-4 text-center">Our Promise</h2>
          <p className="text-center text-muted-foreground max-w-2xl mx-auto">
            We promise to continue innovating and improving our products to meet the evolving needs of Indian families. 
            Your satisfaction and safety are our top priorities, and we stand behind every product with our quality guarantee.
          </p>
        </div>
      </div>
    </div>
  )
}

// Contact Page Component
function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: ''
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    // Handle contact form submission
    toast.success('Message sent successfully! We\'ll get back to you soon.')
    setFormData({ name: '', email: '', message: '' })
  }

  return (
    <div className="container py-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-6">Contact Us</h1>
          <p className="text-xl text-muted-foreground">
            We'd love to hear from you. Send us a message and we'll respond as soon as possible.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-12">
          <div>
            <h2 className="text-2xl font-bold mb-6">Get in Touch</h2>
            <div className="space-y-6">
              <div className="flex items-start space-x-4">
                <Phone className="h-5 w-5 text-primary mt-1" />
                <div>
                  <h3 className="font-semibold">Phone</h3>
                  <p className="text-muted-foreground">+91 9876543210</p>
                  <p className="text-sm text-muted-foreground">Mon-Fri 9am-6pm IST</p>
                </div>
              </div>
              <div className="flex items-start space-x-4">
                <Mail className="h-5 w-5 text-primary mt-1" />
                <div>
                  <h3 className="font-semibold">Email</h3>
                  <p className="text-muted-foreground">support@avershine.com</p>
                  <p className="text-sm text-muted-foreground">We'll respond within 24 hours</p>
                </div>
              </div>
              <div className="flex items-start space-x-4">
                <MapPin className="h-5 w-5 text-primary mt-1" />
                <div>
                  <h3 className="font-semibold">Address</h3>
                  <p className="text-muted-foreground">
                    Avershine India Pvt Ltd<br />
                    123 Business Park<br />
                    Mumbai, Maharashtra 400001
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-4">
                <Truck className="h-5 w-5 text-primary mt-1" />
                <div>
                  <h3 className="font-semibold">Shipping</h3>
                  <p className="text-muted-foreground">
                    Free shipping on orders above ₹499<br />
                    Delivered across India
                  </p>
                </div>
              </div>
            </div>
          </div>

          <Card>
            <CardContent className="p-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="contact-name">Name</Label>
                  <Input
                    id="contact-name"
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="contact-email">Email</Label>
                  <Input
                    id="contact-email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="contact-message">Message</Label>
                  <textarea
                    id="contact-message"
                    rows="5"
                    className="w-full px-3 py-2 border border-input rounded-md resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    required
                  />
                </div>
                <Button type="submit" className="w-full">
                  Send Message
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

// Orders Page Component
function OrdersPage({ user }) {
  const [orders, setOrders] = useState([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (user) {
      loadOrders()
    }
  }, [user])

  const loadOrders = async () => {
    try {
      const response = await fetch('/api/orders', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('auth_token')}`
        }
      })
      
      if (response.ok) {
        const data = await response.json()
        setOrders(data)
      }
    } catch (error) {
      console.error('Error loading orders:', error)
      toast.error('Failed to load orders')
    } finally {
      setIsLoading(false)
    }
  }

  if (!user) {
    return (
      <div className="container py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Please Login</h1>
          <p className="text-muted-foreground">You need to be logged in to view your orders.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="container py-8">
      <h1 className="text-3xl font-bold mb-8">My Orders</h1>
      
      {isLoading ? (
        <div className="text-center py-8">
          <p>Loading orders...</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-muted-foreground">No orders found.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => (
            <Card key={order.id}>
              <CardContent className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-semibold">Order #{order.id}</h3>
                    <p className="text-sm text-muted-foreground">
                      Placed on {new Date(order.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge variant={order.status === 'completed' ? 'default' : 'secondary'}>
                    {order.status}
                  </Badge>
                </div>
                
                <div className="space-y-2">
                  {order.items?.map((item, index) => (
                    <div key={index} className="flex justify-between text-sm">
                      <span>{item.name} ({item.size}) x {item.quantity}</span>
                      <span>₹{item.price * item.quantity}</span>
                    </div>
                  ))}
                </div>
                
                <Separator className="my-4" />
                
                <div className="flex justify-between font-semibold">
                  <span>Total:</span>
                  <span>₹{order.finalTotal}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}