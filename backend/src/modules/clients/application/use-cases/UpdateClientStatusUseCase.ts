import type { AuthFacade } from "../../../auth";
import { type ClientDto, ClientNotFoundError, toClientDto } from "../ClientDto";

export type UpdatableClientStatus = 'ACTIVE' | 'INACTIVE';

export interface ClientStatusWriter {
    updateStatus(tenantId: string, clientId: string, status: UpdatableClientStatus): Promise<void>;

}

export interface UpdateClientStatusInput {
    readonly tenantId: string;
    readonly clientId: string;
    readonly status: UpdatableClientStatus;
}

export class UpdateClientStatusUseCase {
    constructor(
        private readonly authFacade: AuthFacade,
        private readonly statusWriter: ClientStatusWriter
    ){}

    async execute(input: UpdateClientStatusInput): Promise<ClientDto> {
        const found = await this.authFacade.findUserById(input.tenantId, input.clientId);

        if(found === null || found.role !== 'CUSTOMER'){
            throw new ClientNotFoundError();
        }

        await this.statusWriter.updateStatus(input.tenantId, input.clientId, input.status);

        return {
            ...toClientDto(found),
            status: input.status
        }
    }
}