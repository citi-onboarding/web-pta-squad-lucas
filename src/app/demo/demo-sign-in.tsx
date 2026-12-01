import { useId, useState } from "react";

import { demoPeople } from "./demo-people";
import "./demo.css";

type DemoSignInProps = {
  isPending: boolean;
  onChoose: (email: string) => void;
};

export function DemoSignIn({ isPending, onChoose }: DemoSignInProps) {
  const [isOpen, setOpen] = useState(false);
  const regionId = useId();

  return (
    <div className="demo">
      <button
        aria-checked={isOpen}
        aria-controls={regionId}
        className="demo-toggle"
        onClick={() => setOpen(!isOpen)}
        role="switch"
        type="button"
      >
        <span aria-hidden="true" className="demo-track" />
        Modo demonstração
      </button>
      <div hidden={!isOpen} id={regionId}>
        <p className="demo-note">
          Demonstração com pessoas fictícias. Escolha quem vai entrar; nenhuma
          senha é usada.
        </p>
        <ul className="demo-people">
          {demoPeople.map((person) => (
            <li key={person.email}>
              <button
                disabled={isPending}
                onClick={() => onChoose(person.email)}
                type="button"
              >
                <strong>{person.name}</strong>
                <span>{person.title}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
