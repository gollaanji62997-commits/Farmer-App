'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Search, Shield, UserCheck, UserX, Eye } from 'lucide-react'
import { formatDate } from '@/lib/utils'

const mockUsers = [
  { id: '1', name: 'John Farmer', email: 'john@farm.com', role: 'FARMER', status: 'active', joinDate: '2024-01-15', orders: 45 },
  { id: '2', name: 'Sarah Buyer', email: 'sarah@mail.com', role: 'BUYER', status: 'active', joinDate: '2024-02-01', orders: 12 },
  { id: '3', name: 'Mike Organic', email: 'mike@farm.com', role: 'FARMER', status: 'pending', joinDate: '2024-03-10', orders: 0 },
  { id: '4', name: 'Emily Shopper', email: 'emily@mail.com', role: 'BUYER', status: 'banned', joinDate: '2024-01-20', orders: 8 },
]

export default function AdminUsersPage() {
  const [users, setUsers] = useState(mockUsers)
  const [searchQuery, setSearchQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [selectedUser, setSelectedUser] = useState<typeof mockUsers[0] | null>(null)

  const filteredUsers = (Array.isArray(users) ? users : []).filter(u => {
    const matchesSearch = u.name.toLowerCase().includes(searchQuery.toLowerCase()) || u.email.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesRole = roleFilter === 'all' || u.role === roleFilter
    return matchesSearch && matchesRole
  })

  const toggleUserStatus = (userId: string, newStatus: string) => {
    setUsers((Array.isArray(users) ? users : []).map(u => u.id === userId ? { ...u, status: newStatus } : u))
    setSelectedUser(null)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">User Management</h1>
        <p className="text-muted-foreground">Manage platform users</p>
      </div>

      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input placeholder="Search users..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pl-10" />
        </div>
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-48"><SelectValue placeholder="Role" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            <SelectItem value="FARMER">Farmers</SelectItem>
            <SelectItem value="BUYER">Buyers</SelectItem>
            <SelectItem value="ADMIN">Admins</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          <table className="w-full">
            <thead>
              <tr className="border-b bg-gray-50">
                <th className="text-left p-4 font-medium">User</th>
                <th className="text-left p-4 font-medium">Role</th>
                <th className="text-left p-4 font-medium">Status</th>
                <th className="text-left p-4 font-medium">Orders</th>
                <th className="text-left p-4 font-medium">Joined</th>
                <th className="text-right p-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {(Array.isArray(filteredUsers) ? filteredUsers : []).map(user => (
                <tr key={user.id} className="border-b hover:bg-gray-50">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarFallback>{user.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{user.name}</p>
                        <p className="text-sm text-muted-foreground">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <Badge variant={user.role === 'ADMIN' ? 'default' : user.role === 'FARMER' ? 'success' : 'secondary'}>
                      {user.role}
                    </Badge>
                  </td>
                  <td className="p-4">
                    <Badge variant={user.status === 'active' ? 'success' : user.status === 'pending' ? 'warning' : 'destructive'}>
                      {user.status}
                    </Badge>
                  </td>
                  <td className="p-4 text-muted-foreground">{user.orders}</td>
                  <td className="p-4 text-sm text-muted-foreground">{formatDate(user.joinDate)}</td>
                  <td className="p-4 text-right">
                    <Button variant="ghost" size="icon" onClick={() => setSelectedUser(user)}>
                      <Eye className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Dialog open={!!selectedUser} onOpenChange={() => setSelectedUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>User Details</DialogTitle>
          </DialogHeader>
          {selectedUser && (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                  <AvatarFallback className="text-lg">{selectedUser.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="text-xl font-semibold">{selectedUser.name}</h3>
                  <p className="text-muted-foreground">{selectedUser.email}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><span className="text-muted-foreground">Role:</span> <Badge>{selectedUser.role}</Badge></div>
                <div><span className="text-muted-foreground">Status:</span> <Badge>{selectedUser.status}</Badge></div>
                <div><span className="text-muted-foreground">Orders:</span> {selectedUser.orders}</div>
                <div><span className="text-muted-foreground">Joined:</span> {formatDate(selectedUser.joinDate)}</div>
              </div>
              <div className="flex gap-2">
                {selectedUser.status === 'active' ? (
                  <Button variant="destructive" onClick={() => toggleUserStatus(selectedUser.id, 'banned')}>
                    <UserX className="h-4 w-4 mr-2" /> Ban User
                  </Button>
                ) : (
                  <Button onClick={() => toggleUserStatus(selectedUser.id, 'active')}>
                    <UserCheck className="h-4 w-4 mr-2" /> Reactivate
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
