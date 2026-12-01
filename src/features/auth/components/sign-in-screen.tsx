import { useRef } from "react";
import type { ReactNode } from "react";

import { useConnection } from "../queries/use-connection";
import { useSignInFlow } from "../queries/use-sign-in-flow";
import type { Authenticate } from "../queries/sign-in-mutation";
import type {
  ContactPoint,
  LoadScene,
  SceneController,
  StageHandle,
} from "../types/scene";
import type { User } from "../types/user";
import { SceneStage } from "./scene-stage";
import { SignInForm } from "./sign-in-form";
import "./sign-in.css";

type SignInScreenProps = {
  authenticate: Authenticate;
  createdEmail?: string | null;
  // Set when the screen is reached from "Sair".
  entry?: "signed-out";
  // Injected by tests; the scene module is imported by default.
  loadScene?: LoadScene;
  // Where the plug meets the socket, at the instant of the contact.
  onContact?: (point: ContactPoint) => void;
  // The accepted user, when the destination is to be placed.
  onReveal: (user: User) => void;
  // The illustration has painted a picture, 3D or static.
  onStagePainted?: () => void;
  // Extra ways in, placed below the form.
  renderShortcuts?: (shortcuts: {
    isPending: boolean;
    // Signs in without the form, with the same pending state and connection.
    signInAs: (email: string) => void;
  }) => ReactNode;
};

export function SignInScreen({
  authenticate,
  createdEmail,
  entry,
  loadScene,
  onContact,
  onReveal,
  onStagePainted,
  renderShortcuts,
}: SignInScreenProps) {
  const sceneRef = useRef<SceneController | null>(null);
  const stageRef = useRef<StageHandle | null>(null);
  const connect = useConnection({ sceneRef, stageRef, onContact, onReveal });
  const {
    emailRef,
    passwordRef,
    invalidField,
    isPending,
    message,
    handleEdit,
    handleSubmit,
    signInAs,
  } = useSignInFlow({ authenticate, onAccepted: connect });

  return (
    <main className="sign-in">
      <SceneStage
        entry={entry}
        isBusy={isPending}
        loadScene={loadScene}
        onPainted={onStagePainted}
        sceneRef={sceneRef}
        stageRef={stageRef}
      />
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
          {renderShortcuts?.({ isPending, signInAs })}
        </div>
      </div>
    </main>
  );
}
