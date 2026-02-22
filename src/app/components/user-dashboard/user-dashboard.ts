import {
  Component,
  OnInit,
  OnDestroy,
  ViewChild,
  ElementRef,
  AfterViewInit,
  ChangeDetectorRef,
  ViewContainerRef,
  ComponentRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { RoleCountPipe } from '../../role-count-pipe';
import { UserService } from '../../services/user.service';
import { User } from '../../models/user.model';

@Component({
  selector: 'app-user-dashboard',
  standalone: true,
  imports: [CommonModule, RoleCountPipe],
  templateUrl: './user-dashboard.html',
  styleUrls: ['./user-dashboard.scss']
})
export class UserDashboardComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('chartCanvas') chartCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('dynamicComponentContainer', { read: ViewContainerRef }) dynamicContainer!: ViewContainerRef;

  users: User[] = [];
  showModal = false;
  isLoadingChart = true;
  isLoadingModal = false;
  private UserFormComponentRef: ComponentRef<any> | null = null;

  // Pagination
  currentPage = 1;
  pageSize = 5;
  searchQuery = '';

  private subscription!: Subscription;
  private chart: any = null;
  private chartLib: any = null;

  constructor(
    private userService: UserService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.subscription = this.userService.users$.subscribe(users => {
      this.users = users;
      if (this.chart) {
        this.updateChart();
      }
      this.cdr.detectChanges();
    });
  }

  async ngAfterViewInit(): Promise<void> {
    await this.loadChart();
  }

  // Lazy load Chart.js
  private async loadChart(): Promise<void> {
    try {
      this.isLoadingChart = true;
      const { Chart, ArcElement, Tooltip, Legend, PieController } = await import('chart.js');
      Chart.register(ArcElement, Tooltip, Legend, PieController);
      this.chartLib = Chart;
      this.isLoadingChart = false;
      this.cdr.detectChanges();
      setTimeout(() => this.initChart(), 0);
    } catch (err) {
      console.error('Failed to load Chart.js', err);
      this.isLoadingChart = false;
    }
  }

  private initChart(): void {
    if (!this.chartCanvas || !this.chartLib) return;
    const counts = this.userService.getRoleCounts();
    this.chart = new this.chartLib(this.chartCanvas.nativeElement, {
      type: 'pie',
      data: {
        labels: ['Admin', 'Editor', 'Viewer'],
        datasets: [{
          data: [counts.Admin, counts.Editor, counts.Viewer],
          backgroundColor: ['#1c4980', '#2e6db5', '#5a9fd4'],
          borderColor: ['#383838'],
          borderWidth: 2,
          hoverOffset: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: '#e0e0e0',
              font: { size: 13, family: 'DM Sans' },
              padding: 20,
              usePointStyle: true,
              pointStyleWidth: 10
            }
          },
          tooltip: {
            backgroundColor: '#1a1a1a',
            titleColor: '#ffffff',
            bodyColor: '#cccccc',
            borderColor: '#1c4980',
            borderWidth: 1,
            callbacks: {
              label: (ctx: any) => ` ${ctx.label}: ${ctx.parsed} users`
            }
          }
        }
      }
    });
  }

  private updateChart(): void {
    if (!this.chart) return;
    const counts = this.userService.getRoleCounts();
    this.chart.data.datasets[0].data = [counts.Admin, counts.Editor, counts.Viewer];
    this.chart.update('active');
  }

  // Lazy load UserFormComponent
  async openAddUserModal(): Promise<void> {
    if (this.isLoadingModal) return;

    // Render modal first; the container will be available on the next tick.
    this.showModal = true;
    this.isLoadingModal = true;

    try {
      // Let Angular render the modal before we access ViewChild inside it.
      await new Promise<void>(resolve => setTimeout(() => resolve(), 0));

      if (!this.UserFormComponentRef) {
        const { UserFormComponent } = await import('../user-form/user-form');
        if (!this.dynamicContainer) {
          throw new Error('Dynamic component container is not available');
        }

        // Clear any existing component
        this.dynamicContainer.clear();

        // Create the component dynamically
        this.UserFormComponentRef = this.dynamicContainer.createComponent(UserFormComponent);

        // Set input properties
        this.UserFormComponentRef.setInput('onUserAdded', this.onUserAdded.bind(this));
        this.UserFormComponentRef.setInput('onClose', this.closeModal.bind(this));
      }
    } catch (err) {
      console.error('Failed to load UserFormComponent', err);
      this.showModal = false;
      return;
    } finally {
      this.isLoadingModal = false;
    }
  }

  closeModal(): void {
    this.showModal = false;
    this.isLoadingModal = false;

    if (this.UserFormComponentRef) {
      this.UserFormComponentRef.destroy();
      this.UserFormComponentRef = null;
    }

    this.dynamicContainer?.clear();
    queueMicrotask(() => this.cdr.detectChanges());
  }

  onUserAdded(userData: Omit<User, 'id' | 'createdAt'>): void {
    this.closeModal();
    this.userService.addUser(userData);
  }

  // Filtering
  get filteredUsers(): User[] {
    const q = this.searchQuery.toLowerCase();
    return this.users.filter(u =>
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q)
    );
  }

  // Pagination
  get paginatedUsers(): User[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredUsers.slice(start, start + this.pageSize);
  }

  get totalPages(): number {
    return Math.ceil(this.filteredUsers.length / this.pageSize);
  }

  get pages(): number[] {
    return Array.from({ length: this.totalPages }, (_, i) => i + 1);
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
    }
  }

  onSearchChange(val: string): void {
    this.searchQuery = val;
    this.currentPage = 1;
  }

  getRoleBadgeClass(role: string): string {
    const map: Record<string, string> = {
      Admin: 'badge-admin',
      Editor: 'badge-editor',
      Viewer: 'badge-viewer'
    };
    return map[role] || '';
  }

  ngOnDestroy(): void {
    if (this.subscription) this.subscription.unsubscribe();
    if (this.chart) this.chart.destroy();
  }
}
