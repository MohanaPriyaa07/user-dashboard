import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { User, UserRole } from '../models/user.model';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private usersSubject = new BehaviorSubject<User[]>([
    {
      id: '1',
      name: 'Alice Johnson',
      email: 'alice@example.com',
      role: 'Admin',
      createdAt: new Date()
    },
    {
      id: '2',
      name: 'Bob Smith',
      email: 'bob@example.com',
      role: 'Editor',
      createdAt: new Date()
    },
    {
      id: '3',
      name: 'Carol White',
      email: 'carol@example.com',
      role: 'Viewer',
      createdAt: new Date()
    },
    {
      id: '4',
      name: 'David Lee',
      email: 'david@example.com',
      role: 'Viewer',
      createdAt: new Date()
    }
  ]);

  users$: Observable<User[]> = this.usersSubject.asObservable();

  addUser(userData: Omit<User, 'id' | 'createdAt'>): void {
    const newUser: User = {
      ...userData,
      id: Date.now().toString(),
      createdAt: new Date()
    };
    const currentUsers = this.usersSubject.getValue();
    this.usersSubject.next([...currentUsers, newUser]);
  }

  getRoleCounts(): Record<UserRole, number> {
    const users = this.usersSubject.getValue();
    return {
      Admin: users.filter(u => u.role === 'Admin').length,
      Editor: users.filter(u => u.role === 'Editor').length,
      Viewer: users.filter(u => u.role === 'Viewer').length
    };
  }
}
