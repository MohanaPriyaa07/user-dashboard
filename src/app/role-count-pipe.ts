import { Pipe, PipeTransform } from '@angular/core';
import { User, UserRole } from '../app/models/user.model';

@Pipe({
  name: 'roleCount',
  standalone: true
})
export class RoleCountPipe implements PipeTransform {
  transform(users: User[], role: UserRole): number {
    return users.filter(u => u.role === role).length;
  }
}
