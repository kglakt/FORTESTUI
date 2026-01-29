import { BackgroundSelector } from './Lobby/BackgroundSelector';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { readAuth, clearAuth, setRoomCode } from '../lib/auth';
import { Button } from './ui/button';
import { Badge } from './Badge';

interface TopBarProps {
    roomCode?: string | null | undefined;
}

export function TopBar({ roomCode }: TopBarProps) {
    const nav = useNavigate();
    const auth = readAuth();
    const loc = useLocation();
    const isLobby = loc.pathname === "/";

    return (
        <header className="sticky top-0 z-40 w-full border-b border-neutral-200/50 bg-white/60 backdrop-blur-xl shadow-sm">
            <div className="container mx-auto max-w-[1600px] flex h-16 items-center justify-between px-4 sm:px-6">
                <Link to="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
                    <div className="bg-white p-1 rounded-lg border border-neutral-100 shadow-sm">
                        <img src="/header-logo.png" alt="KIDO Group" className="h-6 w-auto object-contain" />
                    </div>
                    <span className="text-lg font-bold tracking-tight text-neutral-900 border-l-2 border-neutral-200 pl-3 uppercase">DMS LÔ TÔ</span>
                    {roomCode && (
                        <Badge variant="outline" className="ml-2 font-mono text-sm">
                            Room: {roomCode}
                        </Badge>
                    )}
                </Link>

                <nav className="flex items-center gap-3">
                    {/* Background Selector (Always available if authed) */}
                    {auth && <BackgroundSelector />}

                    {auth ? (
                        <div className="flex items-center gap-3 pl-3 border-l border-neutral-200">
                            <span className="text-sm font-medium text-neutral-600 hidden sm:inline-block">
                                Hi, {auth.user.displayName || auth.user.username}
                            </span>
                            <Button variant="ghost" size="sm" onClick={() => {
                                setRoomCode(null);
                                clearAuth();
                                nav("/login");
                            }}>
                                Thoát
                            </Button>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2">
                            <Link to="/login">
                                <Button variant="ghost" size="sm">Đăng nhập</Button>
                            </Link>
                            <Link to="/register">
                                <Button variant="primary" size="sm" className="px-5">Đăng ký</Button>
                            </Link>
                        </div>
                    )}
                </nav>
            </div>
        </header>
    );
}
