/** An error whose message is meant for the person using Openlet. */
export class UserError extends Error {
  override name = 'UserError'
}
