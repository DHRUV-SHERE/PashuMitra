import axios from "axios";
import { installInterceptors } from "./api";

// Global axios gets the Bearer token + 401 handling so existing calls need no rewrite.
installInterceptors(axios);
