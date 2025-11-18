import { Component, OnInit, ViewChild } from '@angular/core';
import { HttpClient } from '@angular/common/http'; // Para chamadas API
import { finalize } from 'rxjs/operators'; // Para o loading
import { 
  PoPageAction, 
  PoPageFilter, 
  PoTableColumn,
  PoModalComponent,
  PoModalAction
} from '@po-ui/ng-components';

// --- Módulos Standalone ---
import { CommonModule } from '@angular/common'; 
import { PoPageModule } from '@po-ui/ng-components'; 
import { PoTableModule } from '@po-ui/ng-components';
import { PoModalModule } from '@po-ui/ng-components';
import { PoLabelModule } from '@po-ui/ng-components';
import { PoLoadingModule } from '@po-ui/ng-components'; // Para o <po-loading-overlay>

@Component({
  selector: 'app-order-tracking',
  standalone: true,
  imports: [
    CommonModule, 
    PoPageModule, 
    PoTableModule, 
    PoModalModule, 
    PoLabelModule,
    PoLoadingModule // Importa o módulo de loading
  ],
  templateUrl: './order-tracking.component.html',
  styleUrls: ['./order-tracking.component.css'] 
})
export class OrderTrackingComponent implements OnInit {

  @ViewChild('trackingModal') trackingModal!: PoModalComponent;

  // --- URL da API Protheus ---
  // (Altere para o IP/DNS e Porta do seu servidor REST)
  private readonly apiUrl = 'http://localhost:10003/rest/OrderTrackingService';

  // --- Controle de Loading ---
  public isLoadingList: boolean = false;
  public isLoadingTimeline: boolean = false;

  // --- Propriedades ---
  public trackingModalTitle: string = 'Tracking do Item';
  public trackingData: Array<any> = []; 
  public orderItems: Array<any> = [];

  // --- Ação de fechar o Modal ---
  public readonly closeAction: PoModalAction = {
    label: 'Fechar',
    action: () => this.trackingModal.close()
  };

  // --- Definição do Filtro (Busca única) ---
  public readonly filter: PoPageFilter = {
    action: this.filterAction.bind(this),
    placeholder: 'Buscar Pedido, Cliente, Produto...'
  };

  // --- Definição das Colunas da Tabela ---
  public readonly columns: Array<PoTableColumn> = [
    { property: 'orderId', label: 'Pedido' },
    { property: 'productCode', label: 'Produto' },
    { property: 'productName', label: 'Descrição' },
    { property: 'quantity', label: 'Quantidade', type: 'number' },
    { property: 'value', label: 'Valor', type: 'currency', format: 'BRL' },
    { property: 'deliveryDate', label: 'Data Entrega', type: 'date', format: 'dd/MM/yyyy' },
    { 
      property: 'status', 
      label: 'Status',
      type: 'label',
      labels: [
        { value: 'aberto', color: 'color-08', label: 'Pedido em Aberto' },
        { value: 'faturado', color: 'color-11', label: 'Faturado' },
        { value: 'bloqueado', color: 'color-07', label: 'Bloqueado' }
      ]
    }
  ];

  // --- Ações da Tabela (para cada linha) ---
  public readonly actions: Array<PoPageAction> = [
    { label: 'Ver Tracking', action: this.showTrackingDetail.bind(this) }
  ];

  // --- Injeta o HttpClient ---
  constructor(private http: HttpClient) { }

  ngOnInit(): void {
    // Carrega os dados (sem filtro) quando a tela inicia
    this.filterAction(''); 
  }

  // --- Função chamada pelo filtro (Conectada à API) ---
  private filterAction(filterText: string) {
    this.isLoadingList = true;
    
    // Monta a URL com o parâmetro de filtro
    const url = `${this.apiUrl}/items?filter=${encodeURIComponent(filterText)}`;

    this.http.get<any[]>(url)
      .pipe(
        finalize(() => this.isLoadingList = false) // Desliga o loading no fim
      )
      .subscribe({
        // Sucesso:
        next: (data) => {
          this.orderItems = data;
        },
        // Erro:
        error: (err) => {
          this.isLoadingList = false;
          console.error('Erro ao buscar lista de itens:', err);
          alert('Erro ao conectar com o Protheus. Verifique o console (F12).');
        }
      });
  }

  // --- Função chamada pela Ação "Ver Tracking" (Conectada à API) ---
  private showTrackingDetail(item: any) {
    this.trackingModalTitle = `Tracking: Pedido ${item.orderId} / Item ${item.productCode}`;
    this.isLoadingTimeline = true; // Liga o loading do modal
    this.trackingData = []; // Limpa dados antigos
    this.trackingModal.open(); // Abre o modal (vazio)
    
    // Monta a URL com o R_E_C_N_O_ (que chamamos de 'id' no JSON da API)
    const url = `${this.apiUrl}/status?recno=${item.id}`;

    this.http.get<any[]>(url)
      .pipe(
        finalize(() => this.isLoadingTimeline = false) // Desliga o loading
      )
      .subscribe({
        // Sucesso:
        next: (data) => {
          this.trackingData = data;
        },
        // Erro:
        error: (err) => {
          this.isLoadingTimeline = false;
          console.error('Erro ao buscar status do item:', err);
          alert('Erro ao buscar detalhes do item. Verifique o console (F12).');
          this.trackingModal.close();
        }
      });
  }

  // --- Função auxiliar para o CSS do timeline customizado ---
  public getDotClass(status: string | undefined): string {
    switch (status) {
      case 'done':
        return 'status-done';
      case 'pending':
        return 'status-pending';
      case 'error':
        return 'status-error';
      default:
        return '';
    }
  }
}