import { type ClientSchema, a, defineData } from '@aws-amplify/backend';
import { runDraw } from '../functions/run-draw/resource';

const schema = a
  .schema({
    Group: a
      .model({
        name: a.string().required(),
        budget: a.string().required(),
        inviteCode: a.string().required(),
        organizerId: a.string().required(),
        status: a.enum(['OPEN', 'DRAWN']),
        drawVersion: a.integer().default(0),
      })
      .authorization((allow) => [
        allow.authenticated().to(['read', 'create']),
        allow.ownerDefinedIn('organizerId').to(['update', 'delete']),
      ]),

    Member: a
      .model({
        groupId: a.id().required(),
        userId: a.string().required(),
        displayName: a.string().required(),
        exclusions: a.string().array(),
        isActive: a.boolean().default(true),
      })
      .authorization((allow) => [
        allow.authenticated().to(['read']),
        allow.ownerDefinedIn('userId').to(['create', 'update', 'delete']),
      ]),

    Assignment: a
      .model({
        groupId: a.id().required(),
        drawVersion: a.integer().required(),
        giverUserId: a.string().required(),
        receiverMemberId: a.id().required(),
        receiverName: a.string().required(),
      })
      .authorization((allow) => [
        allow.ownerDefinedIn('giverUserId').to(['read']),
      ]),

    runDraw: a
      .mutation()
      .arguments({
        groupId: a.id().required(),
        dropoutMemberId: a.id(),
      })
      .returns(a.json())
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(runDraw)),
  })
  .authorization((allow) => [allow.resource(runDraw)]);

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
  },
});
