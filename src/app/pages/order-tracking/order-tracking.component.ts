import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProtheusService, OrderItem, StatusItem } from '../../services/protheus.services';
import { 
  PoModule, 
  PoModalComponent, 
  PoTableColumn, 
  PoNotificationService,
  PoPageModule,
  PoTableModule,
  PoButtonModule,
  PoContainerModule,
  PoFieldModule,
  PoModalModule,
  PoInfoModule,
  PoLoadingModule,
  PoTagModule,
  PoStepperModule,
  PoIconModule
} from '@po-ui/ng-components';

@Component({
  selector: 'app-order-tracking',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    PoPageModule,
    PoTableModule,
    PoButtonModule,
    PoContainerModule,
    PoFieldModule,
    PoModalModule,
    PoInfoModule,
    PoLoadingModule,
    PoTagModule,
    PoStepperModule,
    PoIconModule
  ],
  templateUrl: './order-tracking.component.html',
  providers: [ProtheusService]
})
export class OrderTrackingComponent implements OnInit {
  @ViewChild('timelineModal', { static: true }) timelineModal!: PoModalComponent;

  orders: OrderItem[] = [];
  filteredOrders: OrderItem[] = [];
  loading: boolean = false;
  searchTerm: string = '';

  // Paginação
  currentPage: number = 1;
  pageSize: number = 20;
  pageSizeOptions: number[] = [20, 50, 100];
  totalItems: number = 0;

  // Modal de Timeline
  selectedOrder: OrderItem | null = null;
  orderStatus: StatusItem[] = [];
  showTimelineModal: boolean = false;
  loadingTimeline: boolean = false;

  // Propriedades para o template
  filter: string = '';
  items: OrderItem[] = [];

  // Colunas da tabela
  columns: PoTableColumn[] = [
    { 
      property: 'orderId', 
      label: 'Nº Pedido', 
      width: '15%',
      type: 'link',
      action: (order: OrderItem) => this.openTimeline(order)
    },
    { 
      property: 'productCode', 
      label: 'Cód. Produto', 
      width: '15%' 
    },
    { 
      property: 'productName', 
      label: 'Descrição', 
      width: '30%' 
    },
    { 
      property: 'quantity', 
      label: 'Quantidade', 
      width: '10%', 
      type: 'number' 
    },
    { 
      property: 'value', 
      label: 'Valor', 
      width: '15%', 
      type: 'currency', 
      format: 'BRL' 
    },
    { 
      property: 'deliveryDate', 
      label: 'Entrega', 
      width: '15%', 
      type: 'date' 
    },
    { 
      property: 'status', 
      label: 'Status', 
      width: '15%',
      type: 'label',
      labels: [
        { value: 'aberto', color: 'color-08', label: 'Aberto' },
        { value: 'processando', color: 'color-07', label: 'Processando' },
        { value: 'separacao', color: 'color-07', label: 'Separação' },
        { value: 'transito', color: 'color-11', label: 'Trânsito' },
        { value: 'entregue', color: 'color-11', label: 'Entregue' },
        { value: 'faturado', color: 'color-12', label: 'Faturado' },
        { value: 'bloqueado', color: 'color-08', label: 'Bloqueado' }
      ]
    },
    {
      property: 'actions',
      label: 'Ações',
      type: 'icon',
      width: '10%',
      icons: [
        {
          action: (order: OrderItem) => this.openTimeline(order),
          icon: 'po-icon po-icon-timeline',
          tooltip: 'Ver Timeline',
          value: 'timeline'
        }
      ]
    }
  ];

  constructor(
    public protheusService: ProtheusService,
    private poNotification: PoNotificationService
  ) {}

  ngOnInit() {
    console.log('🔧 OrderTrackingComponent iniciado');
    this.loadItems();
    
    // Debug: verificar se o serviço está conectado
    console.log('🔍 Status do serviço:', {
      autenticado: this.protheusService.isAuthenticated(),
      usandoMock: this.protheusService.isUsingMock(),
      token: this.protheusService.isAuthenticated() ? 'Presente' : 'Ausente'
    });
  }

  loadItems() {
    this.loading = true;
    console.log('🔄 Iniciando carregamento de pedidos...');
    
    this.protheusService.getOrders(this.searchTerm).subscribe({
      next: (response: any) => {
        console.log('✅ Resposta recebida:', response);
        this.orders = response.items || response;
        console.log('📦 Pedidos atribuídos:', this.orders.length, 'itens');
        
        this.applyFilter();
        this.loading = false;
        
        console.log('🏁 Carregamento concluído. Loading:', this.loading);
      },
      error: (error: any) => {
        console.error('❌ Erro ao carregar pedidos:', error);
        this.loading = false;
      }
    });
  }

  applyFilter() {
    console.log('🎯 Aplicando filtro...', {
      searchTerm: this.searchTerm,
      ordersCount: this.orders.length
    });
    
    if (this.searchTerm.trim() === '') {
      this.filteredOrders = [...this.orders];
    } else {
      const term = this.searchTerm.toLowerCase();
      this.filteredOrders = this.orders.filter(order =>
        order.orderId.toLowerCase().includes(term) ||
        order.productCode.toLowerCase().includes(term) ||
        order.productName.toLowerCase().includes(term) ||
        order.status.toLowerCase().includes(term)
      );
    }
    
    this.totalItems = this.filteredOrders.length;
    this.currentPage = 1;
    
    console.log('✅ Filtro aplicado:', {
      filteredCount: this.filteredOrders.length,
      totalItems: this.totalItems,
      currentPage: this.currentPage
    });
  }

  onSearch() {
    this.applyFilter();
  }

  onClearSearch() {
    this.searchTerm = '';
    this.applyFilter();
  }

  onFilter(): void {
    this.applyFilter();
  }

  onClearFilter(): void {
    this.filter = '';
    this.applyFilter();
  }

  // Métodos de Paginação
  get paginatedOrders(): OrderItem[] {
    const startIndex = (this.currentPage - 1) * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    return this.filteredOrders.slice(startIndex, endIndex);
  }

  get totalPages(): number {
    return Math.ceil(this.totalItems / this.pageSize);
  }

  get pageInfo(): string {
    const start = ((this.currentPage - 1) * this.pageSize) + 1;
    const end = Math.min(this.currentPage * this.pageSize, this.totalItems);
    return `Mostrando ${start} - ${end} de ${this.totalItems} pedidos`;
  }

  changePage(page: number) {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
    }
  }

  changePageSize(size: number) {
    this.pageSize = size;
    this.currentPage = 1;
  }

  getPageNumbers(): number[] {
    const pages = [];
    const totalPages = this.totalPages;
    const currentPage = this.currentPage;
    
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (currentPage <= 4) {
        for (let i = 1; i <= 5; i++) pages.push(i);
        pages.push(-1);
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 3) {
        pages.push(1);
        pages.push(-1);
        for (let i = totalPages - 4; i <= totalPages; i++) pages.push(i);
      } else {
        pages.push(1);
        pages.push(-1);
        for (let i = currentPage - 1; i <= currentPage + 1; i++) pages.push(i);
        pages.push(-1);
        pages.push(totalPages);
      }
    }
    
    return pages;
  }

  // Métodos do Timeline Modal
  openTimeline(order: OrderItem) {
    console.log('📋 Abrindo timeline para pedido:', order);
    
    this.selectedOrder = order;
    this.loadingTimeline = true;
    
    // Limpa o status anterior
    this.orderStatus = [];

    // CORREÇÃO: Passa o id (recno) em vez do orderId
    this.protheusService.getStatus(order.id).subscribe({
      next: (status: StatusItem[]) => {
        console.log('✅ Timeline carregada:', status);
        this.orderStatus = status;
        this.loadingTimeline = false;
        this.timelineModal.open();
      },
      error: (error: any) => {
        console.error('❌ Erro ao carregar timeline:', error);
        this.loadingTimeline = false;
        
        // Em caso de erro, mostra mensagem mas ainda abre o modal
        this.orderStatus = [{
          label: 'Erro ao carregar histórico',
          description: 'Não foi possível carregar o histórico deste pedido.',
          status: 'error'
        }];
        
        this.timelineModal.open();
      }
    });
  }

  closeTimeline() {
    this.timelineModal.close();
    this.selectedOrder = null;
    this.orderStatus = [];
  }

  // Método para formatar quantidade de forma segura
  formatQuantity(quantity: number): string {
    return quantity ? quantity.toString() : '0';
  }

  // Método auxiliar para traduzir status
  getStatusLabel(status: string): string {
    const statusMap: { [key: string]: string } = {
      'aberto': 'Aberto',
      'processando': 'Processando',
      'separacao': 'Separação',
      'transito': 'Em Trânsito',
      'entregue': 'Entregue',
      'faturado': 'Faturado',
      'bloqueado': 'Bloqueado'
    };
    
    return statusMap[status] || status;
  }

  getStatusColor(status: string): string {
    const colorMap: { [key: string]: string } = {
      'aberto': '08',
      'processando': '07', 
      'separacao': '07',
      'transito': '11',
      'entregue': '11',
      'faturado': '12',
      'bloqueado': '08'
    };
    return colorMap[status] || '08';
  }

  getStatusIcon(status: string): string {
    switch (status) {
      case 'done': return 'po-icon po-icon-ok';
      case 'pending': return 'po-icon po-icon-clock';
      case 'error': return 'po-icon po-icon-warning';
      default: return 'po-icon po-icon-clock';
    }
  }

  formatDate(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR');
  }

  formatDateTime(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleString('pt-BR');
  }
}