import { Router } from '@angular/router';

export function kickOut(router: Router) {
    delete localStorage["auth_token"];
    router.navigate(["/"]);
}