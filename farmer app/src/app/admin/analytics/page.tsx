'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Users, ShoppingBag, DollarSign, TrendingUp, ArrowUpRight } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts'

const platformStats = [
  { title: 'Total Revenue', value: '9,432', change: '+18.2%', icon: DollarSign },
  { title: 'Total Orders', value: '3,891', change: '+156', icon: ShoppingBag },
  { title: 'Active Users', value: '1,234', change: '+12%', icon: Users },
  { title: 'Avg Order Value', value: '3.06', change: '+5.3%', icon: TrendingUp },
]

const userGrowth = [
  { month: 'Jan', farmers: 45, buyers: 120 },
  { month: 'Feb', farmers: 52, buyers: 145 },
  { month: 'Mar', farmers: 58, buyers: 178 },
  { month: 'Apr', farmers: 65, buyers: 210 },
  { month: 'May', farmers: 72, buyers: 256 },
  { month: 'Jun', farmers: 85, buyers: 312 },
]

const salesGrowth = [
  { month: 'Jan', sales: 12000 },
  { month: 'Feb', sales: 15000 },
  { month: 'Mar', sales: 18000 },
  { month: 'Apr', sales: 22000 },
  { month: 'May', sales: 28000 },
  { month: 'Jun', sales: 32000 },
]

const topFarmers = [
  { name: 'John Farm', revenue: 12500, orders: 156 },
  { name: 'Green Acres', revenue: 9800, orders: 124 },
  { name: 'Valley Farm', revenue: 8200, orders: 98 },
  { name: 'Bee Farm', revenue: 6500, orders: 76 },
]

const customerSegments = [
  { name: 'Active Buyers', value: 45, color: '#16a34a' },
  { name: 'One-time Buyers', value: 25, color: '#f59e0b' },
  { name: 'Inactive', value: 20, color: '#6b7280' },
  { name: 'New (30d)', value: 10, color: '#3b82f6' },
]

export default function AdminAnalyticsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Platform Analytics</h1>
        <p className="text-muted-foreground">Comprehensive insights and metrics</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {(Array.isArray(platformStats) ? platformStats : []).map((stat) => (
          <Card key={stat.title}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{stat.title}</p>
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-xs text-green-600 flex items-center mt-1">
                    <ArrowUpRight className="h-3 w-3 mr-1" />{stat.change}
                  </p>
                </div>
                <stat.icon className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="growth" className="space-y-4">
        <TabsList>
          <TabsTrigger value="growth">User Growth</TabsTrigger>
          <TabsTrigger value="sales">Sales Trend</TabsTrigger>
          <TabsTrigger value="farmers">Top Farmers</TabsTrigger>
          <TabsTrigger value="segments">Customer Segments</TabsTrigger>
        </TabsList>

        <TabsContent value="growth">
          <Card>
            <CardHeader><CardTitle>User Growth Over Time</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={350}>
                <LineChart data={userGrowth}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="farmers" stroke="#16a34a" strokeWidth={2} name="Farmers" />
                  <Line type="monotone" dataKey="buyers" stroke="#3b82f6" strokeWidth={2} name="Buyers" />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sales">
          <Card>
            <CardHeader><CardTitle>Platform Sales</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={salesGrowth}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip formatter={(v) => formatCurrency(v as number)} />
                  <Bar dataKey="sales" fill="#16a34a" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="farmers">
          <Card>
            <CardHeader><CardTitle>Top Farmers by Revenue</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-4">
                {(Array.isArray(topFarmers) ? topFarmers : []).map((farmer, i) => (
                  <div key={farmer.name} className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
                    <span className="text-2xl font-bold text-muted-foreground w-8">#{i + 1}</span>
                    <div className="flex-1">
                      <p className="font-medium">{farmer.name}</p>
                      <p className="text-sm text-muted-foreground">{farmer.orders} orders</p>
                    </div>
                    <p className="font-bold text-farmer-600">{formatCurrency(farmer.revenue)}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="segments">
          <Card>
            <CardHeader><CardTitle>Customer Analysis</CardTitle></CardHeader>
            <CardContent>
              <div className="flex items-center justify-center gap-8">
                <ResponsiveContainer width="50%" height={300}>
                  <PieChart>
                    <Pie data={customerSegments} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, value }) => `${name}: ${value}%`}>
                      {(Array.isArray(customerSegments) ? customerSegments : []).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-3">
                  {(Array.isArray(customerSegments) ? customerSegments : []).map((seg) => (
                    <div key={seg.name} className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: seg.color }} />
                      <span className="text-sm">{seg.name}: {seg.value}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
