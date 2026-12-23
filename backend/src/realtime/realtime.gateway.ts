import { OnGatewayConnection, OnGatewayDisconnect, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({ cors: { origin: '*' } })
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server:Server;

  handleConnection(client:Socket) {
    client.emit('connection.status', { connected:true });
  }

  handleDisconnect() {}

  publish(event:string, payload:unknown) {
    this.server?.emit(event,payload);
  }
}
