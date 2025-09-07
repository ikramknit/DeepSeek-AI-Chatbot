
export enum Sender {
  User = 'user',
  Model = 'model',
}

export interface Message {
  id: string;
  text: string;
  sender: Sender;
}
