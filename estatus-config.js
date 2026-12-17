// Conexión a Supabase (proyecto TRACKER REWORK).
// La llave "publishable" es pública por diseño: lo que cada usuario puede ver lo controlan el login y las reglas RLS.
// NUNCA pongas aquí la llave secret / service_role.
window.RW_SUPABASE = {
  url: "https://oadgshbwykovjiyhubqs.supabase.co",
  key: "sb_publishable_eN0keW-Z3fQR4xZl6RlSWA_smhFSKZ3",
  // Tracker principal (index.html): mientras sea false sigue usando el Google Sheet (Apps Script).
  // Para probarlo con Supabase antes del cambio, abre la página con ?supabase=1 (y ?supabase=0 para regresar).
  // El día del cambio, después de importar, cámbialo a true.
  tracker: false
};
