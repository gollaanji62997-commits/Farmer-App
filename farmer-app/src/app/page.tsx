'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/stores/auth-store'
import { Sprout, ShoppingCart, Users, Shield, ArrowRight, Star, Truck, Leaf } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export default function Home() {
  const router = useRouter()
  const { isAuthenticated, user } = useAuthStore()

  useEffect(() => {
    if (isAuthenticated && user) {
      switch (user.role) {
        case 'FARMER':
          router.push('/farmer/dashboard')
          break
        case 'BUYER':
          router.push('/buyer/marketplace')
          break
        case 'ADMIN':
          router.push('/admin/dashboard')
          break
      }
    }
  }, [isAuthenticated, user, router])

  return (
    <div className="min-h-screen bg-gradient-to-br from-farmer-50 to-green-100">
      {/* Hero Section */}
      <header className="container mx-auto px-4 py-6">
        <nav className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sprout className="h-8 w-8 text-farmer-600" />
            <span className="text-2xl font-bold text-farmer-800">FreshFarm</span>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={() => router.push('/login')}>
              Sign In
            </Button>
            <Button onClick={() => router.push('/register')}>
              Get Started
            </Button>
          </div>
        </nav>
      </header>

      {/* Hero Content */}
      <main className="container mx-auto px-4 py-16">
        <div className="text-center max-w-3xl mx-auto mb-20">
          <h1 className="text-5xl md:text-6xl font-bold text-farmer-900 mb-6">
            Fresh Produce,
            <span className="text-farmer-600"> Direct from Farmers</span>
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            Connect with local farmers, buy fresh organic produce, and support your community.
            From farm to table in just a few clicks.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" onClick={() => router.push('/register')} className="text-lg px-8">
              Start Shopping <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
            <Button size="lg" variant="outline" onClick={() => router.push('/register')} className="text-lg px-8">
              Sell Your Products
            </Button>
          </div>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-3 gap-8 mb-20">
          <Card className="border-farmer-200 bg-white/80 backdrop-blur">
            <CardHeader>
              <Leaf className="h-12 w-12 text-farmer-600 mb-4" />
              <CardTitle>100% Organic</CardTitle>
              <CardDescription>
                All products are sourced directly from verified local farmers who practice sustainable agriculture.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-farmer-200 bg-white/80 backdrop-blur">
            <CardHeader>
              <Truck className="h-12 w-12 text-farmer-600 mb-4" />
              <CardTitle>Fast Delivery</CardTitle>
              <CardDescription>
                Get your fresh produce delivered to your doorstep within 24-48 hours of harvest.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-farmer-200 bg-white/80 backdrop-blur">
            <CardHeader>
              <Star className="h-12 w-12 text-farmer-600 mb-4" />
              <CardTitle>Quality Assured</CardTitle>
              <CardDescription>
                Read reviews from other customers and buy with confidence from trusted farmers.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>

        {/* Role Selection */}
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Join Our Community</h2>
          <p className="text-gray-600">Choose how you want to be part of FreshFarm</p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          <Card 
            className="cursor-pointer hover:shadow-lg transition-all hover:-translate-y-1 border-farmer-200"
            onClick={() => router.push('/register?role=buyer')}
          >
            <CardHeader className="text-center">
              <ShoppingCart className="h-16 w-16 text-farmer-600 mx-auto mb-4" />
              <CardTitle className="text-xl">I'm a Buyer</CardTitle>
              <CardDescription>
                Browse and purchase fresh produce from local farmers
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <Button className="w-full">
                Shop Now <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Card>

          <Card 
            className="cursor-pointer hover:shadow-lg transition-all hover:-translate-y-1 border-farmer-200"
            onClick={() => router.push('/register?role=farmer')}
          >
            <CardHeader className="text-center">
              <Sprout className="h-16 w-16 text-farmer-600 mx-auto mb-4" />
              <CardTitle className="text-xl">I'm a Farmer</CardTitle>
              <CardDescription>
                Sell your fresh produce directly to customers
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <Button className="w-full">
                Start Selling <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Card>

          <Card 
            className="cursor-pointer hover:shadow-lg transition-all hover:-translate-y-1 border-farmer-200"
            onClick={() => router.push('/login')}
          >
            <CardHeader className="text-center">
              <Shield className="h-16 w-16 text-farmer-600 mx-auto mb-4" />
              <CardTitle className="text-xl">Admin Access</CardTitle>
              <CardDescription>
                Manage the platform and oversee operations
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <Button className="w-full">
                Admin Login <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-farmer-900 text-white py-8">
        <div className="container mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Sprout className="h-6 w-6" />
            <span className="text-xl font-bold">FreshFarm</span>
          </div>
          <p className="text-farmer-200">
            © 2024 FreshFarm. Connecting local farmers with conscious consumers.
          </p>
        </div>
      </footer>
    </div>
  )
}
