export type User = {
  id: string;
  email: string;
  username: string;
};

export type MenuItem = {
  _id: string;
  name: string;
  description: string;
  type: string;
  price: string;
  createdAt?: string;
  updatedAt?: string;
};
