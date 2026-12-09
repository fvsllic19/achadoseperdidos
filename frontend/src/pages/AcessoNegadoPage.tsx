import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';

export default function AcessoNegadoPage() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="main-container">
        <section className="card denied-card" aria-labelledby="denied-title">
          <span className="denied-code">Erro 403</span>
          <h1 id="denied-title" className="page-title">
            Acesso Negado
          </h1>
          <p className="page-subtitle" style={{ marginBottom: '1.5rem' }}>
            Esta área é restrita a administradores do setor de Achados e Perdidos. Seu perfil atual
            permite apenas consultar objetos disponíveis e pesquisar itens no acervo.
          </p>
          <Link to="/objetos" className="btn btn-primary">
            Voltar para a listagem de objetos
          </Link>
        </section>
      </main>
    </div>
  );
}
