import React from "react";
import { createRoot } from "react-dom/client";
import Auth from "./Login.jsx";
import "./style.css";
window.React = React;
createRoot(document.getElementById("root")).render(<Auth />);
