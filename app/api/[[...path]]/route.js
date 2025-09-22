import { MongoClient } from 'mongodb'
import { v4 as uuidv4 } from 'uuid'
import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import Razorpay from 'razorpay'
import crypto from 'crypto'

// MongoDB connection
let client
let db

async function connectToMongo() {
  if (!client) {
    client = new MongoClient(process.env.MONGO_URL)
    await client.connect()
    db = client.db(process.env.DB_NAME || 'avershine_ecommerce')
  }
  return db
}

// Helper function to handle CORS
function handleCORS(response) {
  response.headers.set('Access-Control-Allow-Origin', process.env.CORS_ORIGINS || '*')
  response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  response.headers.set('Access-Control-Allow-Credentials', 'true')
  return response
}

// Helper function to verify JWT token
function verifyToken(token) {
  try {
    return jwt.verify(token, process.env.JWT_SECRET || 'avershine_secret_key')
  } catch (error) {
    return null
  }
}

// Initialize Razorpay
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
})

// OPTIONS handler for CORS
export async function OPTIONS() {
  return handleCORS(new NextResponse(null, { status: 200 }))
}

// Sample products data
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
    inStock: true,
    createdAt: new Date()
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
    inStock: true,
    createdAt: new Date()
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
    inStock: true,
    createdAt: new Date()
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
    inStock: true,
    createdAt: new Date()
  }
]

// Route handler function
async function handleRoute(request, { params }) {
  const { path = [] } = params
  const route = `/${path.join('/')}`
  const method = request.method

  try {
    const db = await connectToMongo()

    // Root endpoint
    if (route === '/' && method === 'GET') {
      return handleCORS(NextResponse.json({ message: "Avershine API" }))
    }

    // ===== PRODUCT ROUTES =====
    // GET /api/products - Get all products
    if (route === '/products' && method === 'GET') {
      try {
        // First try to get from database
        let products = await db.collection('products').find({}).toArray()
        
        // If no products in database, seed with sample data
        if (products.length === 0) {
          await db.collection('products').insertMany(sampleProducts)
          products = sampleProducts
        }

        // Clean up MongoDB _id field
        const cleanedProducts = products.map(({ _id, ...rest }) => rest)
        
        return handleCORS(NextResponse.json(cleanedProducts))
      } catch (error) {
        console.error('Error fetching products:', error)
        // Fallback to sample products
        return handleCORS(NextResponse.json(sampleProducts))
      }
    }

    // GET /api/products/:id - Get single product
    if (route.startsWith('/products/') && method === 'GET') {
      const productId = route.split('/')[2]
      
      try {
        const product = await db.collection('products').findOne({ id: productId })
        
        if (product) {
          const { _id, ...cleanedProduct } = product
          return handleCORS(NextResponse.json(cleanedProduct))
        } else {
          // Fallback to sample products
          const sampleProduct = sampleProducts.find(p => p.id === productId)
          if (sampleProduct) {
            return handleCORS(NextResponse.json(sampleProduct))
          }
        }
      } catch (error) {
        console.error('Error fetching product:', error)
      }
      
      return handleCORS(NextResponse.json(
        { error: "Product not found" }, 
        { status: 404 }
      ))
    }

    // ===== AUTHENTICATION ROUTES =====
    // POST /api/auth/register - User registration
    if (route === '/auth/register' && method === 'POST') {
      const body = await request.json()
      const { name, email, password } = body

      if (!name || !email || !password) {
        return handleCORS(NextResponse.json(
          { error: "Name, email, and password are required" }, 
          { status: 400 }
        ))
      }

      // Check if user already exists
      const existingUser = await db.collection('users').findOne({ email })
      if (existingUser) {
        return handleCORS(NextResponse.json(
          { error: "User already exists with this email" }, 
          { status: 400 }
        ))
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10)

      // Create user
      const user = {
        id: uuidv4(),
        name,
        email,
        password: hashedPassword,
        createdAt: new Date()
      }

      await db.collection('users').insertOne(user)

      // Generate JWT token
      const token = jwt.sign(
        { userId: user.id, email: user.email },
        process.env.JWT_SECRET || 'avershine_secret_key',
        { expiresIn: '7d' }
      )

      const { password: _, _id, ...userResponse } = user

      return handleCORS(NextResponse.json({
        user: userResponse,
        token
      }))
    }

    // POST /api/auth/login - User login
    if (route === '/auth/login' && method === 'POST') {
      const body = await request.json()
      const { email, password } = body

      if (!email || !password) {
        return handleCORS(NextResponse.json(
          { error: "Email and password are required" }, 
          { status: 400 }
        ))
      }

      // Find user
      const user = await db.collection('users').findOne({ email })
      if (!user) {
        return handleCORS(NextResponse.json(
          { error: "Invalid email or password" }, 
          { status: 401 }
        ))
      }

      // Verify password
      const isValidPassword = await bcrypt.compare(password, user.password)
      if (!isValidPassword) {
        return handleCORS(NextResponse.json(
          { error: "Invalid email or password" }, 
          { status: 401 }
        ))
      }

      // Generate JWT token
      const token = jwt.sign(
        { userId: user.id, email: user.email },
        process.env.JWT_SECRET || 'avershine_secret_key',
        { expiresIn: '7d' }
      )

      const { password: _, _id, ...userResponse } = user

      return handleCORS(NextResponse.json({
        user: userResponse,
        token
      }))
    }

    // GET /api/auth/verify - Verify JWT token
    if (route === '/auth/verify' && method === 'GET') {
      const authHeader = request.headers.get('authorization')
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return handleCORS(NextResponse.json(
          { error: "No token provided" }, 
          { status: 401 }
        ))
      }

      const token = authHeader.substring(7)
      const decoded = verifyToken(token)
      
      if (!decoded) {
        return handleCORS(NextResponse.json(
          { error: "Invalid token" }, 
          { status: 401 }
        ))
      }

      // Get user details
      const user = await db.collection('users').findOne({ id: decoded.userId })
      if (!user) {
        return handleCORS(NextResponse.json(
          { error: "User not found" }, 
          { status: 404 }
        ))
      }

      const { password: _, _id, ...userResponse } = user

      return handleCORS(NextResponse.json(userResponse))
    }

    // ===== ORDER ROUTES =====
    // POST /api/orders/create - Create new order
    if (route === '/orders/create' && method === 'POST') {
      const authHeader = request.headers.get('authorization')
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return handleCORS(NextResponse.json(
          { error: "Authentication required" }, 
          { status: 401 }
        ))
      }

      const token = authHeader.substring(7)
      const decoded = verifyToken(token)
      
      if (!decoded) {
        return handleCORS(NextResponse.json(
          { error: "Invalid token" }, 
          { status: 401 }
        ))
      }

      const body = await request.json()
      const { items, total, shipping } = body

      if (!items || !Array.isArray(items) || items.length === 0) {
        return handleCORS(NextResponse.json(
          { error: "Order items are required" }, 
          { status: 400 }
        ))
      }

      // Create order
      const order = {
        id: uuidv4(),
        userId: decoded.userId,
        items,
        subtotal: total,
        shipping: shipping || 0,
        finalTotal: total + (shipping || 0),
        status: 'pending',
        createdAt: new Date()
      }

      await db.collection('orders').insertOne(order)

      const { _id, ...orderResponse } = order

      return handleCORS(NextResponse.json(orderResponse))
    }

    // GET /api/orders - Get user orders
    if (route === '/orders' && method === 'GET') {
      const authHeader = request.headers.get('authorization')
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return handleCORS(NextResponse.json(
          { error: "Authentication required" }, 
          { status: 401 }
        ))
      }

      const token = authHeader.substring(7)
      const decoded = verifyToken(token)
      
      if (!decoded) {
        return handleCORS(NextResponse.json(
          { error: "Invalid token" }, 
          { status: 401 }
        ))
      }

      const orders = await db.collection('orders')
        .find({ userId: decoded.userId })
        .sort({ createdAt: -1 })
        .toArray()

      // Clean up MongoDB _id field
      const cleanedOrders = orders.map(({ _id, ...rest }) => rest)

      return handleCORS(NextResponse.json(cleanedOrders))
    }

    // ===== RAZORPAY ROUTES =====
    // POST /api/razorpay/create-order - Create Razorpay order
    if (route === '/razorpay/create-order' && method === 'POST') {
      const authHeader = request.headers.get('authorization')
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return handleCORS(NextResponse.json(
          { error: "Authentication required" }, 
          { status: 401 }
        ))
      }

      const token = authHeader.substring(7)
      const decoded = verifyToken(token)
      
      if (!decoded) {
        return handleCORS(NextResponse.json(
          { error: "Invalid token" }, 
          { status: 401 }
        ))
      }

      const body = await request.json()
      const { amount, currency = 'INR', receipt, notes } = body

      if (!amount || amount <= 0) {
        return handleCORS(NextResponse.json(
          { error: "Valid amount is required" }, 
          { status: 400 }
        ))
      }

      try {
        const options = {
          amount: amount * 100, // Razorpay expects amount in paise
          currency,
          receipt: receipt || `receipt_${Date.now()}`,
          notes: notes || {}
        }

        const order = await razorpay.orders.create(options)

        // Store payment record
        const paymentRecord = {
          id: uuidv4(),
          userId: decoded.userId,
          razorpayOrderId: order.id,
          amount: amount,
          currency,
          status: 'created',
          createdAt: new Date()
        }

        await db.collection('payments').insertOne(paymentRecord)

        return handleCORS(NextResponse.json(order))
      } catch (error) {
        console.error('Error creating Razorpay order:', error)
        return handleCORS(NextResponse.json(
          { error: "Failed to create payment order" }, 
          { status: 500 }
        ))
      }
    }

    // POST /api/razorpay/verify-payment - Verify Razorpay payment
    if (route === '/razorpay/verify-payment' && method === 'POST') {
      const authHeader = request.headers.get('authorization')
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return handleCORS(NextResponse.json(
          { error: "Authentication required" }, 
          { status: 401 }
        ))
      }

      const token = authHeader.substring(7)
      const decoded = verifyToken(token)
      
      if (!decoded) {
        return handleCORS(NextResponse.json(
          { error: "Invalid token" }, 
          { status: 401 }
        ))
      }

      const body = await request.json()
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } = body

      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return handleCORS(NextResponse.json(
          { error: "Missing payment verification parameters" }, 
          { status: 400 }
        ))
      }

      try {
        // Create signature to verify payment
        const sign = razorpay_order_id + "|" + razorpay_payment_id
        const expectedSignature = crypto
          .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
          .update(sign)
          .digest("hex")

        const isAuthentic = expectedSignature === razorpay_signature

        if (isAuthentic) {
          // Update payment record
          await db.collection('payments').updateOne(
            { razorpayOrderId: razorpay_order_id },
            { 
              $set: { 
                razorpayPaymentId: razorpay_payment_id,
                status: 'completed',
                completedAt: new Date()
              }
            }
          )

          // Update order status if orderId provided
          if (orderId) {
            await db.collection('orders').updateOne(
              { id: orderId },
              { 
                $set: { 
                  status: 'completed',
                  paymentStatus: 'paid',
                  completedAt: new Date()
                }
              }
            )
          }

          return handleCORS(NextResponse.json({ verified: true }))
        } else {
          return handleCORS(NextResponse.json(
            { verified: false, error: "Payment verification failed" }, 
            { status: 400 }
          ))
        }
      } catch (error) {
        console.error('Payment verification error:', error)
        return handleCORS(NextResponse.json(
          { verified: false, error: "Payment verification failed" }, 
          { status: 500 }
        ))
      }
    }

    // Route not found
    return handleCORS(NextResponse.json(
      { error: `Route ${route} not found` }, 
      { status: 404 }
    ))

  } catch (error) {
    console.error('API Error:', error)
    return handleCORS(NextResponse.json(
      { error: "Internal server error" }, 
      { status: 500 }
    ))
  }
}

// Export all HTTP methods
export const GET = handleRoute
export const POST = handleRoute
export const PUT = handleRoute
export const DELETE = handleRoute
export const PATCH = handleRoute