import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { forkJoin, of } from 'rxjs';
import * as L from 'leaflet';
import { Categoria, Detalhe, Ocorrencia, Perfil, PortalApi, Prioridade, Resumo, Status, Usuario } from './portal-api.service';

const TIMBAUBA_CENTER = { latitude: -7.51, longitude: -35.32 };

@Component({
  selector: 'app-root', standalone: true, imports: [CommonModule, FormsModule],
  template: `
    <main class="auth-shell" *ngIf="!usuario">
      <section class="auth-visual">
        <div class="auth-brand"><img class="city-logo" src="assets/logo-timbauba.png" alt="Prefeitura Municipal de Timbaúba"></div>
        <div class="auth-copy"><p>Uma Timbaúba melhor começa com a participação de todos.</p><h1>Timbaúba.<br><em>Sua voz.</em></h1><span>Registre, acompanhe e ajude a transformar os bairros e espaços públicos do município.</span></div>
        <div class="visual-stamp"><b>01</b><span>Participação<br>que transforma</span></div>
      </section>
      <section class="auth-form-wrap">
        <div class="form-top"><span>PORTAL DO CIDADÃO</span><button class="text-button" (click)="modoCadastro = !modoCadastro">{{ modoCadastro ? 'Já tenho uma conta' : 'Criar conta' }} <b>↗</b></button></div>
        <div class="auth-form">
          <div class="welcome-icon">⌁</div><p class="eyebrow">{{ modoCadastro ? 'BEM-VINDO À COMUNIDADE' : 'BEM-VINDO DE VOLTA' }}</p>
          <h2>{{ modoCadastro ? 'Vamos começar.' : 'Timbaúba conta com você.' }}</h2>
          <p class="muted">{{ modoCadastro ? 'Crie seu acesso para registrar e acompanhar ocorrências.' : 'Acesse sua conta para acompanhar a cidade de perto.' }}</p>
          <form (ngSubmit)="entrar()">
            <label *ngIf="modoCadastro">Seu nome<input name="nome" [(ngModel)]="nome" required placeholder="Como podemos chamar você?"></label>
            <label>E-mail<input name="email" [(ngModel)]="email" required type="email" placeholder="voce@email.com"></label>
            <label>Senha<input name="senha" [(ngModel)]="senha" required type="password" placeholder="Mínimo de 6 caracteres"></label>
            <button class="button primary full" [disabled]="carregando">{{ carregando ? 'Aguarde…' : (modoCadastro ? 'Criar minha conta' : 'Entrar no portal') }} <span>→</span></button>
          </form>
          <p class="error" *ngIf="erro">{{ erro }}</p>
          <div class="demo-accounts"><span>ACESSOS DE DEMONSTRAÇÃO · TIMBAÚBA</span><div><button (click)="preencher('admin@timbauba.example','admin123')">Prefeitura <b>admin@timbauba.example</b></button><button (click)="preencher('obras@timbauba.example','func123')">Obras <b>obras@timbauba.example</b></button><button (click)="preencher('cidadao@timbauba.example','cidadao123')">Cidadão <b>cidadao@timbauba.example</b></button></div></div>
        </div>
        <div class="auth-footer">© 2026 Portal do Cidadão de Timbaúba <span>Feito para cuidar da cidade <b>✳</b></span></div>
      </section>
    </main>

    <div class="app-shell" *ngIf="usuario">
      <aside class="sidebar">
        <div class="brand"><img class="city-logo" src="assets/logo-timbauba.png" alt="Prefeitura Municipal de Timbaúba"><span>portal<strong>cidadão</strong><small>TIMBAÚBA · PE</small></span></div>
        <div class="nav-label">ESPAÇO {{ isPrefeitura ? 'PREFEITURA' : 'CIDADÃO' }}</div>
        <button class="nav-item active"><span>▦</span>{{ isPrefeitura ? 'Visão geral' : 'Minhas ocorrências' }}</button>
        <button *ngIf="!isPrefeitura" class="nav-item" (click)="abrirNova()"><span>＋</span>Registrar ocorrência</button>
        <div class="sidebar-note"><span class="note-icon">✳</span><p>Pequenas atitudes<br>constroem uma cidade<br><b>melhor para todos.</b></p></div>
        <div class="sidebar-profile"><div class="avatar">{{ iniciais }}</div><span><b>{{ usuario.nome }}</b><small>{{ perfilLabel }}</small></span><button title="Sair" (click)="sair()">↗</button></div>
      </aside>

      <section class="workspace">
        <header class="topbar"><div><span class="crumb">Portal do Cidadão · Timbaúba</span><span class="slash">/</span><b>{{ isPrefeitura ? 'Painel da prefeitura' : 'Área do cidadão' }}</b></div><div class="top-actions"><span class="live-dot"></span><span>Sistema atualizado</span><div class="top-avatar">{{ iniciais }}</div></div></header>

        <section class="content" *ngIf="isPrefeitura">
          <div class="page-heading"><div><p class="eyebrow">{{ dataHoje }}</p><h1>Visão geral de Timbaúba<span>.</span></h1><p class="muted">Acompanhe e encaminhe as solicitações da população.</p></div><button class="button dark" (click)="carregarPainel()">↻ <span>Atualizar painel</span></button></div>
          <p class="error-banner" *ngIf="erro">{{ erro }}</p>
          <div class="metrics">
            <article class="metric-card"><span class="metric-icon green">↗</span><div><small>TOTAL DE OCORRÊNCIAS</small><strong>{{ resumo?.total ?? '—' }}</strong><span class="metric-foot">registradas na plataforma</span></div></article>
            <article class="metric-card"><span class="metric-icon amber">◷</span><div><small>AGUARDANDO TRIAGEM</small><strong>{{ resumo?.recebidas ?? '—' }}</strong><span class="metric-foot">recebidas pela prefeitura</span></div></article>
            <article class="metric-card"><span class="metric-icon blue">⌁</span><div><small>EM ANÁLISE</small><strong>{{ resumo?.emAnalise ?? '—' }}</strong><span class="metric-foot">em avaliação da equipe</span></div></article>
            <article class="metric-card"><span class="metric-icon red">!</span><div><small>PRIORIDADE URGENTE</small><strong>{{ resumo?.urgentes ?? '—' }}</strong><span class="metric-foot">precisam de atenção</span></div></article>
          </div>
          <div class="section-heading"><div><h2>Mapa de ocorrências</h2><p>Registros em Timbaúba, Pernambuco</p></div><div class="legend"><span><i class="dot urgent"></i>Urgente</span><span><i class="dot progress"></i>Em andamento</span><span><i class="dot done"></i>Resolvida</span></div></div>
          <div #mapCanvas class="map-canvas"></div>
          <div class="list-heading"><div><h2>Solicitações recentes</h2><p>{{ ocorrencias.length }} ocorrências encontradas</p></div><button class="button outline small" (click)="limparFiltros()">Limpar filtros</button></div>
            <div class="filters"><label>STATUS<select [(ngModel)]="filtroStatus" (change)="carregarOcorrencias()"><option value="">Todos os status</option><option value="RECEBIDO">Recebido</option><option value="EM_ANALISE">Em análise</option><option value="ENCAMINHADO">Encaminhado</option><option value="EM_EXECUCAO">Em execução</option><option value="RESOLVIDO">Resolvido</option></select></label><label>PRIORIDADE<select [(ngModel)]="filtroPrioridade" (change)="carregarOcorrencias()"><option value="">Todas</option><option value="URGENTE">Urgente</option><option value="ALTA">Alta</option><option value="MEDIA">Média</option><option value="BAIXA">Baixa</option></select></label><label>CATEGORIA<select [(ngModel)]="filtroCategoria" (change)="carregarOcorrencias()"><option value="">Todas</option><option *ngFor="let c of categorias" [value]="c.id">{{ c.nome }}</option></select></label><label>BAIRRO<input [(ngModel)]="filtroBairro" (keyup.enter)="carregarOcorrencias()" placeholder="Buscar bairro em Timbaúba"></label><button class="button filter-button" (click)="carregarOcorrencias()">⌕ Filtrar</button></div>
          <div class="table-wrap"><table><thead><tr><th>OCORRÊNCIA</th><th>LOCAL</th><th>STATUS</th><th>PRIORIDADE</th><th>APOIO</th><th></th></tr></thead><tbody>
            <tr *ngFor="let item of ocorrencias" (click)="selecionar(item)"><td><b>{{ item.titulo }}</b><small>{{ item.protocolo }} · {{ item.categoria }}</small></td><td>{{ item.bairro }}<small>{{ item.endereco || 'Endereço informado no mapa' }}</small></td><td><span class="status-pill" [class]="'status-pill '+item.status">{{ statusLabel(item.status) }}</span></td><td><span class="priority-label" [class]="'priority-label '+item.prioridade">{{ prioridadeLabel(item.prioridade) }}</span></td><td>♡ {{ item.confirmacoes }}</td><td class="row-arrow">↗</td></tr>
            <tr *ngIf="!ocorrencias.length"><td colspan="6" class="empty-row">Nenhuma ocorrência para os filtros selecionados.</td></tr>
          </tbody></table></div>
        </section>

        <section class="content citizen-content" *ngIf="!isPrefeitura && !novaOcorrencia">
          <div class="page-heading"><div><p class="eyebrow">CUIDAR DA CIDADE É UM GESTO COLETIVO</p><h1>Olá, {{ primeiroNome }}<span>.</span></h1><p class="muted">Acompanhe as solicitações que você registrou.</p></div><button class="button primary" (click)="abrirNova()">＋ <span>Nova ocorrência</span></button></div>
          <p class="error-banner" *ngIf="erro">{{ erro }}</p>
          <div class="citizen-summary"><div><span class="metric-icon green">◎</span><span><small>MINHAS SOLICITAÇÕES</small><strong>{{ minhasOcorrencias.length }}</strong></span></div><p>Cada registro nos ajuda a construir uma cidade mais cuidadosa e acessível.</p></div>
          <div class="section-heading"><div><h2>Suas ocorrências</h2><p>Histórico e andamento das suas solicitações</p></div></div>
          <div class="citizen-list"><article *ngFor="let item of minhasOcorrencias" class="citizen-card" (click)="selecionar(item)"><div class="citizen-card-top"><span>{{ item.protocolo }}</span><span class="status-pill" [class]="'status-pill '+item.status">{{ statusLabel(item.status) }}</span></div><h3>{{ item.titulo }}</h3><p>{{ item.categoria }} · {{ item.bairro }}</p><div class="progress-track"><i [style.width.%]="progresso(item.status)"></i></div><small>{{ item.confirmacoes }} cidadãos confirmaram <b>→</b></small></article><div *ngIf="!minhasOcorrencias.length" class="empty-state"><span>⌁</span><h3>Sua participação começa aqui</h3><p>Registre um problema urbano para que a prefeitura possa acompanhar.</p><button class="button primary" (click)="abrirNova()">Registrar ocorrência →</button></div></div>
        </section>

        <section class="content form-content" *ngIf="!isPrefeitura && novaOcorrencia">
          <button class="back-link" (click)="novaOcorrencia = false">← Voltar para minhas ocorrências</button>
          <div class="page-heading"><div><p class="eyebrow">NOVO REGISTRO</p><h1>Vamos cuidar disso<span>.</span></h1><p class="muted">Conte o que está acontecendo. A prefeitura acompanha por aqui.</p></div></div>
          <form class="issue-form" (ngSubmit)="registrar()"><div class="form-section"><span class="form-step">01</span><div class="form-fields"><h2>Sobre o problema</h2><label>TÍTULO<input name="titulo" [(ngModel)]="novo.titulo" required maxlength="120" placeholder="Ex.: Poste apagado no Centro"></label><label>CATEGORIA<select name="categoria" [(ngModel)]="novo.categoriaId" required><option value="">Selecione a categoria</option><option *ngFor="let c of categorias" [value]="c.id">{{ c.nome }}</option></select></label><label>DESCRIÇÃO<textarea name="descricao" [(ngModel)]="novo.descricao" required rows="4" placeholder="Descreva o problema e como afeta seu bairro em Timbaúba"></textarea></label></div></div><div class="form-section"><span class="form-step">02</span><div class="form-fields"><h2>Onde acontece?</h2><p class="muted">Digite o endereço para centralizar o mapa, ou marque o local manualmente.</p><div #pickMap class="pick-map"></div><div class="field-grid"><label>LATITUDE<input name="lat" [(ngModel)]="novo.latitude" type="number" step="any" required></label><label>LONGITUDE<input name="lng" [(ngModel)]="novo.longitude" type="number" step="any" required></label></div><label>BAIRRO<input name="bairro" [(ngModel)]="novo.bairro" (ngModelChange)="bairroAlterado()" (blur)="localizarEndereco()" required placeholder="Ex.: Centro, Ozanam ou Timbaubinha"></label><label>ENDEREÇO *<input name="endereco" [(ngModel)]="novo.endereco" (ngModelChange)="enderecoAlterado()" (blur)="localizarEndereco()" (keydown.enter)="localizarEndereco($event)" required maxlength="255" placeholder="Rua, número ou ponto de referência em Timbaúba"><small>{{ localizandoEndereco ? 'Localizando endereço…' : 'Busca por rua e bairro. Se a numeração não estiver no mapa, confira e ajuste o marcador.' }}</small></label><label>FOTO DO PROBLEMA (OPCIONAL)<input name="fotos" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" multiple (change)="selecionarFotos($event)"><small>Até 5 imagens JPG, PNG ou WEBP de até 5 MB cada. Em celulares, use a câmera ou a galeria.</small></label><p class="photo-files" *ngIf="fotosSelecionadas.length">Selecionadas: {{ nomesFotos }}</p></div></div><p class="error" *ngIf="erro">{{ erro }}</p><div class="form-actions"><span>Você receberá um protocolo para acompanhar o andamento.</span><button class="button primary" [disabled]="carregando">{{ carregando ? 'Enviando…' : 'Enviar ocorrência' }} <b>→</b></button></div></form>
        </section>
      </section>
    </div>

    <div class="modal-backdrop" *ngIf="detalhe" (click)="fecharDetalhe()"><section class="detail-modal" (click)="$event.stopPropagation()"><button class="modal-close" (click)="fecharDetalhe()">×</button><p class="eyebrow">{{ detalhe.ocorrencia.protocolo }}</p><h2>{{ detalhe.ocorrencia.titulo }}</h2><p class="muted">{{ detalhe.ocorrencia.categoria }} · {{ detalhe.ocorrencia.bairro }}</p><p class="detail-description">{{ detalhe.ocorrencia.descricao }}</p><div class="detail-photos" *ngIf="fotosVisualizacao.length"><h3>Fotos do problema</h3><div><img *ngFor="let foto of fotosVisualizacao" [src]="foto" alt="Foto anexada à ocorrência"></div></div><div class="detail-meta"><span><small>STATUS</small><b>{{ statusLabel(detalhe.ocorrencia.status) }}</b></span><span><small>PRIORIDADE</small><b>{{ prioridadeLabel(detalhe.ocorrencia.prioridade) }}</b></span><span><small>CONFIRMAÇÕES</small><b>{{ detalhe.ocorrencia.confirmacoes }}</b></span></div><div class="staff-controls" *ngIf="isPrefeitura"><label>Atualizar status<select [(ngModel)]="editStatus"><option value="RECEBIDO">Recebido</option><option value="EM_ANALISE">Em análise</option><option value="ENCAMINHADO">Encaminhado</option><option value="EM_EXECUCAO">Em execução</option><option value="RESOLVIDO">Resolvido</option></select></label><label>Prioridade<select [(ngModel)]="editPrioridade"><option value="BAIXA">Baixa</option><option value="MEDIA">Média</option><option value="ALTA">Alta</option><option value="URGENTE">Urgente</option></select></label><label>Observação<input [(ngModel)]="observacao" placeholder="Anotação para o histórico"></label><button class="button primary" (click)="salvarAtualizacao()">Salvar atualização →</button></div><div class="timeline"><h3>Histórico</h3><div *ngFor="let h of detalhe.historico" class="timeline-row"><i></i><div><b>{{ statusLabel(h.statusNovo) }}</b><span>{{ h.observacao }} · {{ h.usuario }}</span><small>{{ h.criadoEm | date:'dd/MM/yyyy HH:mm' }}</small></div></div></div></section></div>
    <div class="toast" *ngIf="aviso">{{ aviso }}</div>
  `,
})
export class AppComponent implements AfterViewInit, OnDestroy {
  @ViewChild('mapCanvas') mapCanvas?: ElementRef<HTMLDivElement>;
  @ViewChild('pickMap') pickMap?: ElementRef<HTMLDivElement>;
  usuario: Usuario | null = this.lerUsuario();
  modoCadastro = false; nome = ''; email = ''; senha = ''; erro = ''; aviso = ''; carregando = false;
  resumo: Resumo | null = null; ocorrencias: Ocorrencia[] = []; minhasOcorrencias: Ocorrencia[] = []; categorias: Categoria[] = [];
  fotosSelecionadas: File[] = [];
  fotosVisualizacao: string[] = [];
  isPrefeitura = this.usuario?.perfil !== 'CIDADAO'; novaOcorrencia = false; detalhe: Detalhe | null = null;
  filtroStatus = ''; filtroPrioridade = ''; filtroCategoria = ''; filtroBairro = ''; editStatus: Status = 'RECEBIDO'; editPrioridade: Prioridade = 'MEDIA'; observacao = '';
  novo = { titulo: '', categoriaId: '', descricao: '', ...TIMBAUBA_CENTER, endereco: '', bairro: '' };
  private map?: L.Map; private pick?: L.Map; private pickMarker?: L.Marker; private markers?: L.LayerGroup; private avisoTimer?: ReturnType<typeof setTimeout>;
  localizandoEndereco = false; private enderecoLocalizado = ''; private consultaEndereco = 0;
  private aoEnviarDepoisDaBusca?: () => void;
  private localizacaoManual = false;
  constructor(private readonly api: PortalApi) { if (this.usuario) this.carregarDados(); }
  ngAfterViewInit(): void { this.inicializarMapa(); }
  ngOnDestroy(): void { this.map?.remove(); this.pick?.remove(); this.liberarFotosVisualizacao(); if (this.avisoTimer) clearTimeout(this.avisoTimer); }
  get iniciais(): string { return (this.usuario?.nome ?? 'PC').split(' ').slice(0, 2).map(p => p[0]).join('').toUpperCase(); }
  get perfilLabel(): string { return this.usuario?.perfil === 'CIDADAO' ? 'Cidadão' : this.usuario?.perfil === 'ADMIN' ? 'Administrador' : 'Funcionário municipal'; }
  get primeiroNome(): string { return this.usuario?.nome.split(' ')[0] ?? ''; }
  get nomesFotos(): string { return this.fotosSelecionadas.map(arquivo => arquivo.name).join(', '); }
  get dataHoje(): string { return new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' }).format(new Date()).toLocaleUpperCase('pt-BR'); }
  private lerUsuario(): Usuario | null { try { return JSON.parse(localStorage.getItem('portal-user') ?? 'null') as Usuario | null; } catch { return null; } }
  preencher(email: string, senha: string): void { this.email = email; this.senha = senha; this.modoCadastro = false; }
  entrar(): void {
    this.erro = ''; this.carregando = true;
    if (this.modoCadastro) {
      this.api.cadastrar(this.nome, this.email, this.senha).subscribe({ next: () => {
        this.modoCadastro = false; this.carregando = false; this.mostrarAviso('Conta criada. Entre para continuar.'); this.senha = '';
      }, error: (e: unknown) => { this.carregando = false; this.erro = this.mensagemErro(e, 'Não foi possível criar a conta.'); } });
      return;
    }
    this.api.login(this.email, this.senha).subscribe({ next: auth => {
      localStorage.setItem('portal-token', auth.token); localStorage.setItem('portal-user', JSON.stringify(auth.usuario));
      this.usuario = auth.usuario; this.isPrefeitura = auth.usuario.perfil !== 'CIDADAO'; this.carregando = false; this.carregarDados();
      if (this.isPrefeitura) setTimeout(() => this.inicializarMapa(), 30);
    }, error: (e: unknown) => { this.carregando = false; this.erro = this.mensagemErro(e, 'Não foi possível entrar. Confira seus dados.'); } });
  }
  sair(): void { localStorage.removeItem('portal-token'); localStorage.removeItem('portal-user'); this.usuario = null; this.isPrefeitura = false; this.ocorrencias = []; this.resumo = null; }
  carregarDados(): void { this.isPrefeitura ? this.carregarPainel() : this.carregarCidadao(); }
  carregarPainel(): void { this.erro = ''; this.api.categorias().subscribe({ next: x => this.categorias = x }); this.api.resumo().subscribe({ next: r => this.resumo = r, error: e => this.erro = this.mensagemErro(e, 'Falha ao carregar indicadores.') }); this.carregarOcorrencias(); }
  carregarOcorrencias(): void {
    this.api.ocorrencias({ status: this.filtroStatus, prioridade: this.filtroPrioridade, categoriaId: this.filtroCategoria, bairro: this.filtroBairro }).subscribe({
      next: items => { this.ocorrencias = items; setTimeout(() => this.renderMarkers(), 0); },
      error: e => this.erro = this.mensagemErro(e, 'Falha ao carregar ocorrências da prefeitura.')
    });
  }
  carregarCidadao(): void { this.erro = ''; this.api.categorias().subscribe({ next: x => this.categorias = x }); this.api.minhas().subscribe({ next: x => this.minhasOcorrencias = x, error: e => this.erro = this.mensagemErro(e, 'Falha ao carregar suas ocorrências.') }); }
  limparFiltros(): void { this.filtroStatus = ''; this.filtroPrioridade = ''; this.filtroCategoria = ''; this.filtroBairro = ''; this.carregarOcorrencias(); }
  selecionar(item: Ocorrencia): void {
    const requisicaoFotos = ++this.requisicaoFotos;
    this.liberarFotosVisualizacao();
    const req = this.isPrefeitura ? this.api.detalhe(item.id) : this.api.detalheCidadao(item.id);
    req.subscribe({ next: x => {
      this.detalhe = x; this.editStatus = x.ocorrencia.status; this.editPrioridade = x.ocorrencia.prioridade; this.observacao = '';
      if (x.fotos.length) forkJoin(x.fotos.map(foto => this.api.buscarFoto(foto.url))).subscribe({
        next: arquivos => { if (requisicaoFotos === this.requisicaoFotos) this.fotosVisualizacao = arquivos.map(arquivo => URL.createObjectURL(arquivo)); },
        error: () => this.mostrarAviso('Não foi possível carregar as fotos desta ocorrência.')
      });
    } });
  }
  fecharDetalhe(): void { this.detalhe = null; this.requisicaoFotos++; this.liberarFotosVisualizacao(); }
  private requisicaoFotos = 0;
  private liberarFotosVisualizacao(): void { this.fotosVisualizacao.forEach(url => URL.revokeObjectURL(url)); this.fotosVisualizacao = []; }
  salvarAtualizacao(): void { if (!this.detalhe) return; this.api.atualizar(this.detalhe.ocorrencia.id, { status: this.editStatus, prioridade: this.editPrioridade, observacao: this.observacao }).subscribe({ next: () => { const id = this.detalhe?.ocorrencia.id; this.fecharDetalhe(); this.carregarPainel(); if (id) this.mostrarAviso('Ocorrência atualizada com sucesso.'); }, error: e => this.erro = this.mensagemErro(e, 'Não foi possível salvar a atualização.') }); }
  abrirNova(): void { this.novaOcorrencia = true; this.erro = ''; this.api.categorias().subscribe({ next: x => this.categorias = x }); setTimeout(() => this.inicializarMapa(true), 30); }
  selecionarFotos(event: Event): void {
    const input = event.target as HTMLInputElement;
    const arquivos = Array.from(input.files ?? []);
    const formatosAceitos = ['image/jpeg', 'image/png', 'image/webp'];
    if (arquivos.length > 5 || arquivos.some(arquivo => !formatosAceitos.includes(arquivo.type) || arquivo.size > 5 * 1024 * 1024)) {
      input.value = '';
      this.fotosSelecionadas = [];
      this.erro = 'Selecione até 5 imagens JPG, PNG ou WEBP com no máximo 5 MB cada.';
      return;
    }
    this.fotosSelecionadas = arquivos;
    this.erro = '';
  }
  registrar(): void {
    if (this.novo.endereco.trim() && this.enderecoLocalizado !== this.chaveBuscaEndereco() && !this.localizacaoManual) {
      this.localizarEndereco(undefined, () => this.enviarRegistro());
      return;
    }
    this.enviarRegistro();
  }
  private enviarRegistro(): void {
    this.carregando = true; this.erro = '';
    this.api.criar({ ...this.novo, categoriaId: Number(this.novo.categoriaId) }).subscribe({ next: result => {
      const arquivos = [...this.fotosSelecionadas];
      const envios = arquivos.length ? forkJoin(arquivos.map(arquivo => this.api.enviarFoto(result.id, arquivo))) : of([]);
      envios.subscribe({
        next: () => this.finalizarRegistro(result.protocolo, false),
        error: () => this.finalizarRegistro(result.protocolo, true)
      });
    }, error: e => { this.carregando = false; this.erro = this.mensagemErro(e, 'Não foi possível registrar a ocorrência.'); } });
  }
  private finalizarRegistro(protocolo: string, falhaFoto: boolean): void {
    this.carregando = false; this.novaOcorrencia = false; this.fotosSelecionadas = [];
    this.enderecoLocalizado = ''; this.localizacaoManual = false;
    this.novo = { titulo: '', categoriaId: '', descricao: '', ...TIMBAUBA_CENTER, endereco: '', bairro: '' };
    this.carregarCidadao();
    this.mostrarAviso(falhaFoto
      ? `Ocorrência ${protocolo} registrada, mas não foi possível enviar a foto.`
      : `Ocorrência registrada · protocolo ${protocolo}`);
  }
  statusLabel(s: Status): string { return ({ RECEBIDO: 'Recebido', EM_ANALISE: 'Em análise', ENCAMINHADO: 'Encaminhado', EM_EXECUCAO: 'Em execução', RESOLVIDO: 'Resolvido' })[s]; }
  prioridadeLabel(p: Prioridade): string { return ({ BAIXA: 'Baixa', MEDIA: 'Média', ALTA: 'Alta', URGENTE: 'Urgente' })[p]; }
  progresso(s: Status): number { return ({ RECEBIDO: 16, EM_ANALISE: 36, ENCAMINHADO: 56, EM_EXECUCAO: 78, RESOLVIDO: 100 })[s]; }
  private inicializarMapa(picker = false): void {
    const el = picker ? this.pickMap?.nativeElement : this.mapCanvas?.nativeElement;
    if (!el) return;
    if (picker) {
      this.pick?.remove(); this.pick = L.map(el, { zoomControl: false }).setView([this.novo.latitude, this.novo.longitude], 13);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap' }).addTo(this.pick);
      L.control.zoom({ position: 'bottomright' }).addTo(this.pick);
      const pickerIcon = L.divIcon({
        className: 'map-pin-wrap',
        html: '<span class="map-pin" style="--pin:#367858"></span>',
        iconSize: [22, 22],
        iconAnchor: [11, 11]
      });
      const marker = this.pickMarker = L.marker([this.novo.latitude, this.novo.longitude], { draggable: true, icon: pickerIcon }).addTo(this.pick);
      marker.on('dragend', () => this.atualizarCoordenadas(marker.getLatLng().lat, marker.getLatLng().lng));
      this.pick.on('click', e => { marker.setLatLng(e.latlng); this.atualizarCoordenadas(e.latlng.lat, e.latlng.lng); });
      setTimeout(() => this.pick?.invalidateSize(), 100);
    } else {
      this.map?.remove(); this.map = L.map(el, { zoomControl: false }).setView([TIMBAUBA_CENTER.latitude, TIMBAUBA_CENTER.longitude], 13);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap' }).addTo(this.map);
      L.control.zoom({ position: 'bottomright' }).addTo(this.map);
      this.markers = L.layerGroup().addTo(this.map); setTimeout(() => this.renderMarkers(), 80);
    }
  }
  enderecoAlterado(): void { this.buscaEnderecoAlterada(); }
  bairroAlterado(): void { this.buscaEnderecoAlterada(); }
  private buscaEnderecoAlterada(): void { this.enderecoLocalizado = ''; this.localizacaoManual = false; this.consultaEndereco++; this.localizandoEndereco = false; this.aoEnviarDepoisDaBusca = undefined; }
  private chaveBuscaEndereco(): string { return `${this.novo.endereco.trim()}|${this.novo.bairro.trim()}`; }
  localizarEndereco(event?: Event, aoConcluir?: () => void): void {
    if (event) event.preventDefault();
    const endereco = this.novo.endereco.trim();
    const chaveBusca = this.chaveBuscaEndereco();
    if (!endereco || this.enderecoLocalizado === chaveBusca) { if (aoConcluir) aoConcluir(); return; }
    if (this.localizandoEndereco) { if (aoConcluir) this.aoEnviarDepoisDaBusca = aoConcluir; return; }
    const consulta = ++this.consultaEndereco;
    this.localizandoEndereco = true;
    this.api.localizarEndereco(endereco, this.novo.bairro).subscribe({
      next: ponto => {
        if (consulta !== this.consultaEndereco) return;
        this.enderecoLocalizado = chaveBusca;
        this.novo.latitude = ponto.latitude; this.novo.longitude = ponto.longitude; this.localizacaoManual = false;
        this.pick?.setView([ponto.latitude, ponto.longitude], 17);
        this.pickMarker?.setLatLng([ponto.latitude, ponto.longitude]);
        this.erro = '';
        const continuar = aoConcluir ?? this.aoEnviarDepoisDaBusca;
        this.aoEnviarDepoisDaBusca = undefined;
        if (continuar) continuar();
      },
      error: () => {
        if (consulta !== this.consultaEndereco) return;
        this.erro = 'Não foi possível localizar esse endereço em Timbaúba. Ajuste o ponto no mapa e tente novamente.';
        this.aoEnviarDepoisDaBusca = undefined;
      },
      complete: () => { if (consulta === this.consultaEndereco) this.localizandoEndereco = false; },
    });
  }
  private renderMarkers(): void {
    if (!this.map || !this.markers) return; this.markers.clearLayers();
    for (const item of this.ocorrencias) {
      const color = item.prioridade === 'URGENTE' ? '#df6959' : item.status === 'RESOLVIDO' ? '#6b9a72' : '#d8a34b';
      const icon = L.divIcon({ className: 'map-pin-wrap', html: `<span class="map-pin" style="--pin:${color}"></span>`, iconSize: [22, 22], iconAnchor: [11, 11] });
      L.marker([item.latitude, item.longitude], { icon }).bindTooltip(`${item.titulo} · ${item.bairro}`).on('click', () => this.selecionar(item)).addTo(this.markers!);
    }
  }
  private atualizarCoordenadas(lat: number, lng: number): void { this.novo.latitude = Number(lat.toFixed(6)); this.novo.longitude = Number(lng.toFixed(6)); this.localizacaoManual = true; }
  private mensagemErro(error: unknown, fallback: string): string { const e = error as HttpErrorResponse; return typeof e.error?.mensagem === 'string' ? e.error.mensagem : (e.status === 0 ? 'Não foi possível conectar à API. Confirme se o backend está em execução.' : fallback); }
  private mostrarAviso(text: string): void { this.aviso = text; if (this.avisoTimer) clearTimeout(this.avisoTimer); this.avisoTimer = setTimeout(() => this.aviso = '', 4200); }
}
