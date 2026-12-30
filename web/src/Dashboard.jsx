import React, { useState, useEffect } from 'react';
import { LogOut, Wallet, Users, Landmark, Bell, Home, ChevronRight, History, Calendar, Settings } from 'lucide-react';
import Socios from './components/Socios';
import Movimientos from './components/Movimientos';
import Prestamos from './components/Prestamos';
import GridSemanalSimple from './components/GridSemanalSimple';
import Configuracion from './components/Configuracion';
import MisAbonos from './components/MisAbonos';

const Dashboard = ({ user, onLogout }) => {
    const [currentView, setCurrentView] = useState('home');
    const [stats, setStats] = useState({
        saldo_total: 0,
        total_socios: 0,
        prestamos_activos: 0,
        recientes: [],
        avisos: []
    });
    const [loading, setLoading] = useState(true);
    const [showNotices, setShowNotices] = useState(false);

    const fetchJsonList = async (url) => {
        try {
            const response = await fetch(url);
            const data = await response.json();
            return data.success && Array.isArray(data.data) ? data.data : [];
        } catch (error) {
            console.error(`Error fetching ${url}:`, error);
            return [];
        }
    };

    const fetchStats = async () => {
        setLoading(true);
        try {
            // Si no es admin, filtramos por su ID
            const query = user.rol !== 'admin' ? `?usuario_id=${user.id}` : '';
            const [socios, prestamos, movimientos, avisos] = await Promise.all([
                fetchJsonList(`./api/socios/list.php${query}`),
                fetchJsonList(`./api/prestamos/list.php${query}`),
                fetchJsonList(`./api/movimientos/list.php${query}`),
                fetchJsonList('./api/avisos/list.php')
            ]);

            const nextStats = {
                saldo_total: socios.reduce((sum, socio) => sum + parseFloat(socio.saldo_total || 0), 0),
                total_socios: socios.length,
                prestamos_activos: prestamos.filter((prestamo) => prestamo.estado === 'activo').length,
                recientes: movimientos.slice(0, 5).map((movimiento) => ({
                    ...movimiento,
                    nombre_completo: movimiento.nombre_completo || movimiento.socio_nombre || ''
                })),
                avisos: avisos.slice(0, 5)
            };
            setStats(nextStats);

            // Para no-admin: verificar si hay avisos nuevos
            if (user.rol !== 'admin' && nextStats.avisos.length > 0) {
                const avisosLeidos = JSON.parse(localStorage.getItem(`avisos_leidos_${user.id}`) || '[]');
                const hayNuevos = nextStats.avisos.some(a => !avisosLeidos.includes(a.id));
                if (hayNuevos) {
                    setShowNotices(true);
                }
            }
        } catch (error) {
            console.error('Error fetching stats:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStats();

        // Auto-refresh stats
        const interval = setInterval(fetchStats, 30000);
        return () => clearInterval(interval);
    }, [user.id]);

    const renderView = () => {
        switch (currentView) {
            case 'socios':
                // RBAC: Solo admin puede ver socios
                if (user.rol !== 'admin') {
                    setCurrentView('home');
                    return null;
                }
                return <Socios user={user} />;
            case 'movimientos':
                // RBAC: Solo admin puede ver el historial completo
                if (user.rol !== 'admin') {
                    setCurrentView('home');
                    return null;
                }
                return <Movimientos user={user} />;
            case 'prestamos': return <Prestamos user={user} />;
            case 'abonos_semanal':
                // Si es admin, ve control. Si es socio, ve su grid.
                if (user.rol === 'admin') {
                    return <GridSemanalSimple user={user} />;
                } else {
                    return <MisAbonos user={user} />;
                }
            case 'config':
                // RBAC: Solo admin puede ver config
                if (user.rol !== 'admin') {
                    setCurrentView('home');
                    return null;
                }
                return <Configuracion user={user} />;
            case 'home':
            default:
                return (
                    <div className="animate-fade-in">
                        {user.rol === 'admin' ? (
                            <>
                                {/* Stats Grid (ADMIN ONLY) */}
                                <div style={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                                    gap: '24px',
                                    marginBottom: '40px'
                                }}>
                                    <div className="glass-panel clickable-card" onClick={() => setCurrentView('movimientos')} style={{ padding: '24px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
                                            <Wallet color="var(--primary-light)" />
                                            <span style={{ color: 'var(--success)', fontSize: '0.8rem' }}>{loading ? '...' : 'Actualizado'}</span>
                                        </div>
                                        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Saldo Total en Caja</p>
                                        <h2 style={{ fontSize: '2rem', marginTop: '8px' }}>
                                            ${parseFloat(stats.saldo_total).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                                        </h2>
                                    </div>

                                    <div className="glass-panel clickable-card" onClick={() => setCurrentView('prestamos')} style={{ padding: '24px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
                                            <Landmark color="var(--warning)" />
                                        </div>
                                        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Préstamos Activos</p>
                                        <h2 style={{ fontSize: '2rem', marginTop: '8px' }}>{stats.prestamos_activos}</h2>
                                    </div>

                                    <div className="glass-panel clickable-card" onClick={() => setCurrentView('socios')} style={{ padding: '24px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
                                            <Users color="var(--primary-light)" />
                                            <ChevronRight size={18} color="var(--text-muted)" />
                                        </div>
                                        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Total Socios</p>
                                        <h2 style={{ fontSize: '2rem', marginTop: '8px' }}>{stats.total_socios}</h2>
                                    </div>
                                </div>

                                {/* Recent Activity (ADMIN ONLY) */}
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '24px' }}>
                                    <div className="glass-panel" style={{ padding: '24px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                                            <h3>Movimientos Recientes</h3>
                                            <button onClick={() => setCurrentView('movimientos')} style={{ background: 'transparent', border: 'none', color: 'var(--primary)', fontSize: '0.85rem', fontWeight: '600', cursor: 'pointer' }}>Ver historial</button>
                                        </div>
                                        {stats.recientes.length === 0 ? (
                                            <div style={{ padding: '40px', textAlign: 'center', background: '#f8fafc', borderRadius: '12px' }}>
                                                <p style={{ color: 'var(--text-muted)' }}>No hay movimientos registrados.</p>
                                            </div>
                                        ) : (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                                {stats.recientes.map(m => (
                                                    <div key={m.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: '#f8fafc', borderRadius: '10px' }}>
                                                        <div>
                                                            <div style={{ fontSize: '0.9rem', fontWeight: '500' }}>{m.nombre_completo}</div>
                                                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{m.tipo} - {new Date(m.fecha_operacion).toLocaleDateString()}</div>
                                                        </div>
                                                        <div style={{ fontWeight: 'bold', color: (m.tipo === 'aportacion' ? 'var(--success)' : 'var(--danger)') }}>
                                                            ${parseFloat(m.monto).toLocaleString()}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </>
                        ) : (
                            /* SOCIO VIEW */
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
                                <div className="glass-panel clickable-card" onClick={() => setCurrentView('abonos_semanal')} style={{ padding: '30px', borderLeft: '4px solid var(--primary)' }}>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                        <Calendar size={32} color="var(--primary)" />
                                        <h2 style={{ fontSize: '1.5rem' }}>Mis Abonos</h2>
                                        <p style={{ color: 'var(--text-muted)' }}>Consulta tu semana actual y pagos.</p>
                                    </div>
                                </div>

                                <div className="glass-panel clickable-card" onClick={() => setCurrentView('prestamos')} style={{ padding: '30px', borderLeft: '4px solid var(--warning)' }}>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                        <Landmark size={32} color="var(--warning)" />
                                        <h2 style={{ fontSize: '1.5rem' }}>Mis Préstamos</h2>
                                        <p style={{ color: 'var(--text-muted)' }}>Solicita o revisa el estado de tu préstamo.</p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Modal removed - now global */}
                    </div>
                );

        }
    };


    return (
        <div className="dashboard-container" style={{ maxWidth: '1300px', margin: '0 auto', minHeight: '100vh' }}>
            <header style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '20px',
                marginBottom: '30px',
                padding: '10px 0'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <img src="./logo_caja.png" alt="Logo" style={{ height: '48px', width: 'auto', objectFit: 'contain' }} />
                        <div>
                            <h1 style={{ fontSize: '1.1rem', marginBottom: '2px', lineHeight: '1.2' }}>{user.nombre_completo}</h1>
                            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                <span style={{
                                    background: '#eff6ff',
                                    color: 'var(--primary)',
                                    fontSize: '0.7rem',
                                    padding: '2px 8px',
                                    borderRadius: '12px',
                                    fontWeight: 'bold',
                                    textTransform: 'uppercase'
                                }}>{user.rol}</span>
                                <span style={{
                                    background: '#f0fdf4',
                                    color: '#16a34a',
                                    fontSize: '0.65rem',
                                    padding: '2px 6px',
                                    borderRadius: '8px',
                                    fontWeight: '600'
                                }}>v5.23</span>
                            </div>
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: '10px' }}>
                        {/* Notification Bell (for non-admin users) */}
                        {user.rol !== 'admin' && stats.avisos && stats.avisos.length > 0 && (
                            <button onClick={() => setShowNotices(true)} style={{
                                background: '#fef3c7',
                                border: '1px solid #fde68a',
                                color: '#d97706',
                                width: '40px',
                                height: '40px',
                                borderRadius: '50%',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                transition: 'var(--transition)',
                                position: 'relative'
                            }} title="Ver Avisos">
                                <Bell size={20} />
                                {(() => {
                                    const avisosLeidos = JSON.parse(localStorage.getItem(`avisos_leidos_${user.id}`) || '[]');
                                    const sinLeer = stats.avisos.filter(a => !avisosLeidos.includes(a.id)).length;
                                    return sinLeer > 0 ? (
                                        <span style={{
                                            position: 'absolute',
                                            top: '-2px',
                                            right: '-2px',
                                            background: '#dc2626',
                                            color: 'white',
                                            fontSize: '0.65rem',
                                            fontWeight: 'bold',
                                            width: '18px',
                                            height: '18px',
                                            borderRadius: '50%',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center'
                                        }}>{sinLeer}</span>
                                    ) : null;
                                })()}
                            </button>
                        )}

                        <button onClick={onLogout} style={{
                            background: '#fef2f2',
                            border: '1px solid #fee2e2',
                            color: '#ef4444',
                            width: '40px',
                            height: '40px',
                            borderRadius: '50%',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'var(--transition)'
                        }} title="Cerrar Sesión">
                            <LogOut size={20} />
                        </button>
                    </div>
                </div>

                {/* Desktop/Tablet Top Nav (Hidden on Mobile, replaced by Bottom Nav) */}
                <nav className="desktop-top-nav" style={{
                    display: 'flex',
                    gap: '10px',
                    padding: '5px'
                }}>
                    {[
                        { id: 'home', icon: <Home size={18} />, label: 'Inicio' },
                        { id: 'socios', icon: <Users size={18} />, label: 'Socios' },
                        { id: 'abonos_semanal', icon: <Calendar size={18} />, label: 'Abonos' },
                        { id: 'prestamos', icon: <Landmark size={18} />, label: 'Préstamos' },
                        { id: 'movimientos', icon: <History size={18} />, label: 'Historial' },
                        { id: 'config', icon: <Settings size={18} />, label: 'Config' }
                    ].filter(item => {
                        // V5.6 RBAC: Socios NO ven Socios, Config, ni Movimientos
                        if (user.rol !== 'admin') {
                            return item.id !== 'socios' && item.id !== 'config' && item.id !== 'movimientos';
                        }
                        return true;
                    }).map(item => (
                        <button
                            key={item.id}
                            onClick={() => setCurrentView(item.id)}
                            className={`nav-link ${currentView === item.id ? 'active' : ''}`}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                padding: '8px 16px',
                                fontSize: '0.85rem',
                                borderRadius: '8px',
                                border: 'none',
                                background: currentView === item.id ? 'var(--primary-light)' : 'transparent',
                                color: currentView === item.id ? 'var(--primary)' : 'var(--text-muted)',
                                cursor: 'pointer',
                                fontWeight: '600'
                            }}
                        >
                            {item.icon}
                            <span>{item.label}</span>
                        </button>
                    ))}
                </nav>
            </header >

            <main>{renderView()}</main>

            {/* Footer with Branding */}
            <footer style={{
                textAlign: 'center',
                padding: '20px',
                color: 'var(--text-muted)',
                fontSize: '0.8rem',
                borderTop: '1px solid var(--border)',
                marginTop: 'auto'
            }}>
                <p>Sistema de Caja de Ahorro v5.23</p>
                <p style={{ fontWeight: '600', color: 'var(--primary)', marginTop: '5px' }}>
                    Created by MASC MEDIA 2026
                </p>
            </footer>

            {/* FIXED BOTTOM NAVIGATION (Mobile Only) */}
            <nav className="mobile-bottom-nav">
                {[
                    { id: 'home', icon: <Home size={22} />, label: 'Inicio' },
                    { id: 'socios', icon: <Users size={22} />, label: 'Socios', adminOnly: true },
                    { id: 'prestamos', icon: <Landmark size={22} />, label: 'Préstamos' },
                    { id: 'abonos_semanal', icon: <Calendar size={22} />, label: 'Abonos' },
                    { id: 'config', icon: <Settings size={22} />, label: 'Más', adminOnly: true }
                ].filter(item => !item.adminOnly || user.rol === 'admin').map((item) => (
                    <button
                        key={item.id}
                        onClick={() => setCurrentView(item.id)}
                        className={`bottom-nav-item ${currentView === item.id ? 'active' : ''}`}
                    >
                        {item.icon}
                        <span>{item.label}</span>
                    </button>
                ))}
            </nav>

            {/* Notices Popup (Global) */}
            {showNotices && (
                <div className="modal-overlay" style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center',
                    justifyContent: 'center', zIndex: 2000, padding: '20px'
                }}>
                    <div className="glass-panel animate-fade-in" style={{
                        width: '100%', maxWidth: '450px', padding: '30px', position: 'relative'
                    }}>
                        <h3 style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <Bell color="var(--warning)" size={24} /> Avisos Importantes
                        </h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', maxHeight: '60vh', overflowY: 'auto' }}>
                            {stats.avisos.map(aviso => {
                                const avisosLeidos = JSON.parse(localStorage.getItem(`avisos_leidos_${user.id}`) || '[]');
                                const isRead = avisosLeidos.includes(aviso.id);
                                return (
                                    <div key={aviso.id} style={{
                                        background: isRead ? '#f1f5f9' : '#f0f9ff',
                                        padding: '15px',
                                        borderRadius: '12px',
                                        borderLeft: isRead ? '4px solid #cbd5e1' : '4px solid var(--primary-light)',
                                        opacity: isRead ? 0.8 : 1
                                    }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                            <h4 style={{ fontSize: '1rem', color: isRead ? '#64748b' : 'var(--primary)', marginBottom: '5px' }}>{aviso.titulo}</h4>
                                            {!isRead && <span style={{ fontSize: '0.6rem', background: '#ef4444', color: 'white', padding: '2px 6px', borderRadius: '10px' }}>NUEVO</span>}
                                        </div>
                                        <p style={{ fontSize: '0.9rem', color: 'var(--text-main)', lineHeight: '1.4' }}>{aviso.contenido}</p>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px' }}>
                                            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                                                {new Date(aviso.fecha_publicacion || aviso.fecha_creacion || Date.now()).toLocaleString()}
                                            </span>
                                            {isRead && <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Leído</span>}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                        <button
                            onClick={() => {
                                setShowNotices(false);
                                // 1. Obtener leídos actuales
                                const leidosPrevios = JSON.parse(localStorage.getItem(`avisos_leidos_${user.id}`) || '[]');
                                // 2. Agregar los nuevos IDs (evitando duplicados)
                                const nuevosIds = stats.avisos.map(a => a.id);
                                const combinados = [...new Set([...leidosPrevios, ...nuevosIds])];
                                // 3. Guardar persistente
                                localStorage.setItem(`avisos_leidos_${user.id}`, JSON.stringify(combinados));
                            }}
                            className="btn-primary"
                            style={{ width: '100%', marginTop: '25px' }}
                        >
                            Entendido
                        </button>
                    </div>
                </div>
            )}
        </div >
    );
};

export default Dashboard;
