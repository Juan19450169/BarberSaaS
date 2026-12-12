import type { AuthFacade } from "../../../auth";
import { 
    CLIENT_STATUSES, 
    type ClientDto,
    type ClientStatus,
    ClientValidationError,
    toClientDto
    } from "../ClientDto";

    export interface ListClientInput {
        readonly tenantId: string;
        readonly search?: string | undefined;
        readonly status?: ClientStatus | undefined;
    }

    export class ListClientsUseCase {
        constructor(private readonly authFacade: AuthFacade){}

        async execute(input: ListClientInput): Promise<ClientDto[]>{
            if(input.status !== undefined && !CLIENT_STATUSES.includes(input.status)){
                throw new ClientValidationError(`El estado debe ser uno de: ${CLIENT_STATUSES.join(', ')}`);

            }

            const search = input.search?.trim ().toLowerCase() ?? '';
            const user = await this.authFacade.ListUserByTenant(input.tenantId);

            return user
            .filter((user) => user.role === 'CUSTOMER')
            .filter((user) => input.status === undefined || user.status === input.status)
            .filter((user) =>
            search === '' || 
            user.email.toLowerCase().includes(search) || 
            (user.fullName ?? '').toLowerCase().includes(search),
        )
            .map(toClientDto)
        }


    }