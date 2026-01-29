import { useEffect } from "react";
import { disconnectSocket } from "../lib/socket";
import { LoginLayout } from "../components/Login/LoginLayout";
import { LeftInfoPanel } from "../components/Login/LeftInfoPanel";
import { LoginForm } from "../components/Login/LoginForm";

export default function Login() {
    // Ensure we start with a clean slate
    useEffect(() => {
        disconnectSocket();
    }, []);

    return (
        <LoginLayout
            left={<LeftInfoPanel />}
            right={<LoginForm />}
        />
    );
}
