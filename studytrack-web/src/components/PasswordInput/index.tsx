import { useState } from "react";
import { FaEye, FaEyeSlash, FaLock } from "react-icons/fa";

interface Props {
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoComplete?: string;
  invalid?: boolean;
}

export default function PasswordInput({ id, value, onChange, placeholder = "••••••••", autoComplete, invalid }: Props) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="input-icon">
      <FaLock />
      <input
        id={id}
        className={`field ${invalid ? "invalid" : ""}`}
        type={visible ? "text" : "password"}
        placeholder={placeholder}
        value={value}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
      />
      <button
        type="button"
        className="reveal"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
      >
        {visible ? <FaEyeSlash /> : <FaEye />}
      </button>
    </div>
  );
}
