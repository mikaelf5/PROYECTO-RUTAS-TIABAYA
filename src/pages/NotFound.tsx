import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="page">
      <div className="card border-0 shadow-sm empty-state">
        <h1 className="h3">Página no encontrada</h1>
        <p className="text-body-secondary">La dirección no corresponde a ninguna sección del prototipo.</p>
        <Link to="/" className="btn btn-primary">
          Volver al inicio
        </Link>
      </div>
    </div>
  );
}
