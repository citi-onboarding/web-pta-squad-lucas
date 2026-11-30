import { useSignInFlow } from "../queries/use-sign-in-flow";
import type { Authenticate } from "../queries/sign-in-mutation";
import type { User } from "../types/user";
import { BrandMark } from "./brand-mark";
import { SignInForm } from "./sign-in-form";
import "./sign-in.css";

type SignInScreenProps = {
  authenticate: Authenticate;
  createdEmail?: string | null;
  onSignedIn: (user: User) => void;
};

export function SignInScreen({
  authenticate,
  createdEmail,
  onSignedIn,
}: SignInScreenProps) {
  const {
    emailRef,
    passwordRef,
    invalidField,
    isPending,
    message,
    handleEdit,
    handleSubmit,
  } = useSignInFlow({ authenticate, onSignedIn });

  return (
    <main className="sign-in">
      <div className="stage">
        <BrandMark />
      </div>
      <div className="panel">
        <div className="view">
          <h1>Bem-vindo(a) de volta</h1>
          <p className="sub">Acesse sua conta na DistriLux.</p>
          {createdEmail ? (
            <p className="notice" role="status">
              Senha criada. Entre com seu e-mail e senha.
            </p>
          ) : null}
          <SignInForm
            defaultEmail={createdEmail ?? ""}
            emailRef={emailRef}
            invalidField={invalidField}
            isPending={isPending}
            message={message}
            onEdit={handleEdit}
            onSubmit={handleSubmit}
            passwordRef={passwordRef}
          />
        </div>
        <footer className="foot">
          Portal de Pedidos DistriLux · Uso interno
        </footer>
      </div>
    </main>
  );
}
