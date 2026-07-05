require "test_helper"

class Api::AuthTest < ActionDispatch::IntegrationTest
  include ApiTestHelpers

  test "register returns user and bearer token" do
    email = "register-#{SecureRandom.hex(4)}@example.com"

    register_user(email: email, password: "Secret123", name: "Reg User")

    assert_response :success
    body = response.parsed_body
    assert body["access_token"].present?
    assert_operator body["access_token"].length, :>, 20
    assert_equal "bearer", body["token_type"]
    assert_equal email, body.dig("user", "email")
    assert_equal "Reg User", body.dig("user", "name")
    assert body.dig("user", "id").present?
    assert body.dig("user", "created_at").present?
    refute body["user"].key?("password")
    refute body["user"].key?("password_digest")
  end

  test "register duplicate email returns 400" do
    email = "dup-#{SecureRandom.hex(4)}@example.com"
    register_user!(email: email, password: "Secret123", name: "First")

    register_user(email: email, password: "Secret123", name: "Dup")

    assert_response :bad_request
    assert_match(/already/i, response.parsed_body["detail"])
  end

  test "register short password returns 422" do
    register_user(
      email: "short-#{SecureRandom.hex(4)}@example.com",
      password: "abc",
      name: "Short"
    )

    assert_response :unprocessable_entity
  end

  test "register missing password returns 422" do
    post api_auth_register_path,
         params: { email: "nopass-#{SecureRandom.hex(4)}@example.com", name: "No Pass" },
         as: :json

    assert_response :unprocessable_entity
  end

  test "login success returns user and token" do
    email = "login-#{SecureRandom.hex(4)}@example.com"
    password = "Secret123"
    register_user!(email: email, password: password, name: "Login User")

    login_user(email: email, password: password)

    assert_response :success
    body = response.parsed_body
    assert_equal email, body.dig("user", "email")
    assert body["access_token"].present?
  end

  test "login wrong password returns 401" do
    email = "wrongpw-#{SecureRandom.hex(4)}@example.com"
    register_user!(email: email, password: "Secret123", name: "User")

    login_user(email: email, password: "wrong-pw")

    assert_response :unauthorized
    assert_equal "Invalid email or password", response.parsed_body["detail"]
  end

  test "login unknown email returns 401" do
    login_user(email: "nobody-#{SecureRandom.hex(4)}@example.com", password: "any")

    assert_response :unauthorized
    assert_equal "Invalid email or password", response.parsed_body["detail"]
  end

  test "me without token returns 401" do
    get api_auth_me_path, as: :json

    assert_response :unauthorized
    assert_equal "Not authenticated", response.parsed_body["detail"]
  end

  test "me with valid token returns current user" do
    email = "me-#{SecureRandom.hex(4)}@example.com"
    auth = register_user!(email: email, password: "Secret123", name: "Me User")

    get api_auth_me_path, headers: bearer(auth["access_token"]), as: :json

    assert_response :success
    body = response.parsed_body
    assert_equal email, body["email"]
    assert_equal auth.dig("user", "id"), body["id"]
  end

  test "me with bad token returns 401" do
    get api_auth_me_path, headers: bearer("not-a-real-jwt"), as: :json

    assert_response :unauthorized
  end

  test "logout returns ok" do
    auth = register_user!

    post api_auth_logout_path, headers: bearer(auth["access_token"]), as: :json

    assert_response :success
    assert_equal({ "ok" => true }, response.parsed_body)
  end
end
