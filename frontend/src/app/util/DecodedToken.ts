import { JwtPayload } from "jwt-decode";

export interface DecodedJWT extends JwtPayload {
    id :number;
    role :string;
    iat :number;
    exp :number;
}