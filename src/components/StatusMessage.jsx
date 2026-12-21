export default function StatusMessage({ icon, title, children, action }) {
  return (
    <div className="status" role="status">
      {icon && <div className="status__icon">{icon}</div>}
      <h2 className="status__title">{title}</h2>
      {children && <p className="status__text">{children}</p>}
      {action && <div className="status__action">{action}</div>}
    </div>
  );
}
