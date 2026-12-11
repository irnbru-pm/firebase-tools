import { expect } from "chai";
import * as fs from "fs";
import { auth } from "google-auth-library";
import * as os from "os";
import * as path from "path";
import * as sinon from "sinon";

import * as defaultCredentials from "./defaultCredentials";
import type { Account } from "./types/auth";

describe("defaultCredentials", () => {
  it("keeps managed sessions off disk and leaves existing credentials alone", async () => {
    const home = fs.mkdtempSync(path.join(os.tmpdir(), "firebase-tools-test-"));
    const previous = process.env.HOME;
    process.env.HOME = home;
    try {
      const account: Account = {
        user: { email: "user@domain.com" },
        tokens: { access_token: "fixture-access", refresh_token: "fixture-refresh" },
      };
      expect(await defaultCredentials.getCredentialPathAsync(account)).to.be.undefined;
      expect(fs.readdirSync(home)).to.deep.equal([]);

      const dir = path.join(home, ".config", "firebase");
      fs.mkdirSync(dir, { recursive: true });
      const credential = path.join(dir, "user_domain_com_application_default_credentials.json");
      fs.writeFileSync(credential, "existing fixture");
      defaultCredentials.clearCredentials(account);
      expect(fs.readFileSync(credential, "utf8")).to.equal("existing fixture");
    } finally {
      if (previous === undefined) delete process.env.HOME;
      else process.env.HOME = previous;
      fs.rmSync(home, { recursive: true, force: true });
    }
  });

  it("detects independently configured application default credentials", async () => {
    const findDefault = sinon.stub(auth, "getApplicationDefault");
    try {
      findDefault.resolves();
      expect(await defaultCredentials.hasDefaultCredentials()).to.be.true;
      findDefault.rejects(new Error("No application default credentials"));
      expect(await defaultCredentials.hasDefaultCredentials()).to.be.false;
    } finally {
      findDefault.restore();
    }
  });
});
