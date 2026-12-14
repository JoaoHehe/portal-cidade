import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export type Perfil = 'CIDADAO' | 'FUNCIONARIO' | 'ADMIN';
export type Status = 'RECEBIDO' | 'EM_ANALISE' | 'ENCAMINHADO' | 'EM_EXECUCAO' | 'RESOLVIDO';
export type Prioridade = 'BAIXA' | 'MEDIA' | 'ALTA' | 'URGENTE';
export interface Usuario { id: number; nome: string; email: string; perfil: Perfil }
export interface Categoria { id: number; nome: string; descricao?: string }
export interface Ocorrencia {
  id: number; protocolo: string; titulo: string; descricao: string; categoria: string; status: Status;
  prioridade: Prioridade; latitude: number; longitude: number; endereco?: string; bairro: string;
  criadoEm: string; confirmacoes: number;
}
export interface Historico { statusAnterior: Status | null; statusNovo: Status; observacao: string; usuario: string; criadoEm: string }
export interface Detalhe { ocorrencia: Ocorrencia; fotos: { id: number; tipo: 'ANTES' | 'DEPOIS'; url: string }[]; historico: Historico[] }
export interface Resumo { total: number; recebidas: number; emAnalise: number; urgentes: number; resolvidas: number }
export interface PontoGeocodificado { latitude: number; longitude: number }

@Injectable({ providedIn: 'root' })
export class PortalApi {
  private readonly base = window.location.port === '4200' ? 'http://localhost:8081/api' : '/api';
  constructor(private readonly http: HttpClient) {}

  login(email: string, senha: string): Observable<{ token: string; usuario: Usuario }> {
    return this.http.post<{ token: string; usuario: Usuario }>(`${this.base}/auth/login`, { email, senha });
  }
  cadastrar(nome: string, email: string, senha: string): Observable<Usuario> {
    return this.http.post<Usuario>(`${this.base}/auth/cadastro`, { nome, email, senha });
  }
  categorias(): Observable<Categoria[]> { return this.http.get<Categoria[]>(`${this.base}/categorias`, { headers: this.headers() }); }
  minhas(): Observable<Ocorrencia[]> { return this.http.get<Ocorrencia[]>(`${this.base}/ocorrencias/minhas`, { headers: this.headers() }); }
  criar(dados: object): Observable<Ocorrencia> { return this.http.post<Ocorrencia>(`${this.base}/ocorrencias`, dados, { headers: this.headers() }); }
  localizarEndereco(endereco: string, bairro?: string): Observable<PontoGeocodificado> {
    let params = new HttpParams().set('endereco', endereco);
    if (bairro?.trim()) params = params.set('bairro', bairro.trim());
    return this.http.get<PontoGeocodificado>(`${this.base}/ocorrencias/localizar-endereco`, { headers: this.headers(), params });
  }
  enviarFoto(ocorrenciaId: number, arquivo: File): Observable<{ id: number; tipo: 'ANTES'; enviadoEm: string; url: string }> {
    const dados = new FormData();
    dados.append('arquivo', arquivo);
    return this.http.post<{ id: number; tipo: 'ANTES'; enviadoEm: string; url: string }>(
      `${this.base}/ocorrencias/${ocorrenciaId}/fotos`, dados, { headers: this.headers() });
  }
  buscarFoto(url: string): Observable<Blob> {
    const caminho = url.startsWith('/api') ? url.slice(4) : url;
    return this.http.get(`${this.base}${caminho}`, { headers: this.headers(), responseType: 'blob' });
  }
  resumo(): Observable<Resumo> { return this.http.get<Resumo>(`${this.base}/prefeitura/resumo`, { headers: this.headers() }); }
  ocorrencias(filtros: { status?: string; prioridade?: string; categoriaId?: string; bairro?: string }): Observable<Ocorrencia[]> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(filtros)) if (value) params = params.set(key, value);
    return this.http.get<Ocorrencia[]>(`${this.base}/prefeitura/ocorrencias`, { headers: this.headers(), params });
  }
  detalhe(id: number): Observable<Detalhe> { return this.http.get<Detalhe>(`${this.base}/prefeitura/ocorrencias/${id}`, { headers: this.headers() }); }
  detalheCidadao(id: number): Observable<Detalhe> { return this.http.get<Detalhe>(`${this.base}/ocorrencias/${id}`, { headers: this.headers() }); }
  atualizar(id: number, dados: { status?: Status; prioridade?: Prioridade; observacao?: string }): Observable<Ocorrencia> {
    return this.http.patch<Ocorrencia>(`${this.base}/prefeitura/ocorrencias/${id}`, dados, { headers: this.headers() });
  }
  private headers(): Record<string, string> {
    const token = localStorage.getItem('portal-token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  }
}
