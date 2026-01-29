import { useEffect } from "react";
import { disconnectSocket } from "../lib/socket";
import { LoginLayout } from "../components/Login/LoginLayout";
import { LeftInfoPanel } from "../components/Login/LeftInfoPanel";
import { RegisterForm } from "../components/Login/RegisterForm";

export default function Register() {
    // Ensure we start with a clean slate
    useEffect(() => {
        disconnectSocket();
    }, []);

    return (
        <LoginLayout
            left={<LeftInfoPanel />}
            right={<RegisterForm />}
        />
    );
}

